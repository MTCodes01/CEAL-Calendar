import hashlib
import math
import os
import re
import uuid
from xml.sax.saxutils import escape

from django.core.cache import cache
from django.db.models import Q
from django.http import Http404, HttpResponse
from django.utils import timezone
from django.views import View
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .models import Event
from .serializers import PublicEventSerializer, build_event_slug

CANONICAL_SITE_URL = os.getenv('CANONICAL_SITE_URL', 'https://calendar.sreedevss.in').rstrip('/')
HEX_PREFIX_RE = re.compile(r'^[0-9a-f]{8}$', re.IGNORECASE)
FULL_UUID_RE = re.compile(
    r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$',
    re.IGNORECASE,
)


class PublicReadThrottle(ScopedRateThrottle):
    scope = 'public'


def _get_events_cache_version():
    version = cache.get('events_cache_version')
    if not version:
        version = str(uuid.uuid4())
        cache.set('events_cache_version', version, timeout=None)
    return version


class PublicEventListView(APIView):
    """
    Publicly accessible read-only endpoint for listing CEAL events.
    Never exposes private user data or club credentials.
    """
    permission_classes = [permissions.AllowAny]
    throttle_classes = [PublicReadThrottle]

    def get(self, request):
        upcoming = request.query_params.get('upcoming', '').lower()
        club_slug = request.query_params.get('club', '').strip()
        query = request.query_params.get('q', '').strip()
        page_raw = request.query_params.get('page', '').strip()
        page_size_raw = (
            request.query_params.get('page_size', '').strip()
            or request.query_params.get('limit', '').strip()
        )

        page = max(1, int(page_raw)) if page_raw.isdigit() else 1
        if page_size_raw.isdigit():
            page_size = max(1, min(int(page_size_raw), 100))
        elif page_raw.isdigit():
            page_size = 12
        else:
            page_size = 100

        version = _get_events_cache_version()
        raw_key = f"public_{version}_{upcoming}_{club_slug}_{query}_{page}_{page_size}"
        cache_key = f"public_events_{hashlib.md5(raw_key.encode('utf-8')).hexdigest()}"
        cached = cache.get(cache_key)
        if cached is not None:
            resp = Response(cached)
            resp['Cache-Control'] = 'public, max-age=60, stale-while-revalidate=300'
            return resp

        qs = Event.objects.select_related('club', 'club__parent').prefetch_related('collaborating_clubs')
        now = timezone.now()

        if upcoming == 'true':
            qs = qs.filter(end__gte=now).order_by('start')
        elif upcoming == 'false':
            qs = qs.filter(end__lt=now).order_by('-start')
        else:
            qs = qs.order_by('-start')

        if club_slug:
            qs = qs.filter(
                Q(club__slug=club_slug)
                | Q(club__parent__slug=club_slug)
                | Q(collaborating_clubs__slug=club_slug)
            ).distinct()

        if query:
            qs = qs.filter(
                Q(title__icontains=query)
                | Q(description__icontains=query)
                | Q(location__icontains=query)
                | Q(club__name__icontains=query)
            ).distinct()

        total_count = qs.count()
        total_pages = max(1, math.ceil(total_count / page_size))
        page = min(page, total_pages)
        offset = (page - 1) * page_size
        page_items = qs[offset : offset + page_size]

        serializer = PublicEventSerializer(page_items, many=True)
        data = {
            'results': serializer.data,
            'count': total_count,
            'page': page,
            'limit': page_size,
            'total_pages': total_pages,
        }
        cache.set(cache_key, data, timeout=300 if upcoming in ('true', 'false') else 3600)
        resp = Response(data)
        resp['Cache-Control'] = 'public, max-age=60, stale-while-revalidate=300'
        return resp


class PublicEventDetailView(APIView):
    """
    Publicly accessible read-only endpoint for a single event resolved by slug or UUID.
    Returns event details and related public events.
    """
    permission_classes = [permissions.AllowAny]
    throttle_classes = [PublicReadThrottle]

    def get(self, request, slug):
        version = _get_events_cache_version()
        cache_key = f"public_event_detail_{version}_{hashlib.md5(slug.encode('utf-8')).hexdigest()}"
        cached = cache.get(cache_key)
        if cached is not None:
            resp = Response(cached)
            resp['Cache-Control'] = 'public, max-age=60, stale-while-revalidate=300'
            return resp

        base_qs = Event.objects.select_related('club', 'club__parent').prefetch_related('collaborating_clubs')
        event = None

        if FULL_UUID_RE.match(slug):
            event = base_qs.filter(id=slug).first()
        else:
            short_id = slug.rsplit('-', 1)[-1]
            if HEX_PREFIX_RE.match(short_id):
                candidates = list(base_qs.filter(id__istartswith=short_id)[:5])
                for candidate in candidates:
                    if build_event_slug(candidate) == slug:
                        event = candidate
                        break
                if event is None and candidates:
                    event = candidates[0]

        if event is None:
            raise Http404("Event not found.")

        now = timezone.now()
        related_qs = (
            base_qs.filter(Q(club=event.club) | Q(collaborating_clubs=event.club))
            .exclude(id=event.id)
            .distinct()
        )
        upcoming_related = list(related_qs.filter(end__gte=now).order_by('start')[:3])
        if len(upcoming_related) < 3:
            needed = 3 - len(upcoming_related)
            existing_ids = [e.id for e in upcoming_related]
            past_related = list(
                related_qs.exclude(id__in=existing_ids).order_by('-start')[:needed]
            )
            related = upcoming_related + past_related
        else:
            related = upcoming_related

        payload = {
            'event': PublicEventSerializer(event).data,
            'related_events': PublicEventSerializer(related, many=True).data,
        }
        cache.set(cache_key, payload, timeout=900)
        resp = Response(payload)
        resp['Cache-Control'] = 'public, max-age=60, stale-while-revalidate=300'
        return resp


class SitemapXMLView(View):
    """
    Dynamic XML sitemap for public pages and public events.
    Automatically reflects event creations, updates, and deletions via Redis cache versioning.
    """

    def get(self, request):
        version = _get_events_cache_version()
        cache_key = f"sitemap_xml_{version}"
        cached_xml = cache.get(cache_key)
        if cached_xml is not None:
            resp = HttpResponse(cached_xml, content_type='application/xml; charset=utf-8')
            resp['Cache-Control'] = 'public, max-age=300, stale-while-revalidate=600'
            return resp

        now = timezone.now()
        now_iso = now.strftime('%Y-%m-%dT%H:%M:%SZ')

        urls = [
            {
                'loc': f"{CANONICAL_SITE_URL}/",
                'lastmod': now_iso,
                'changefreq': 'daily',
                'priority': '1.0',
            },
            {
                'loc': f"{CANONICAL_SITE_URL}/events",
                'lastmod': now_iso,
                'changefreq': 'daily',
                'priority': '0.9',
            },
        ]

        events = Event.objects.only('id', 'title', 'updated_at', 'end').order_by('-start')[:5000]
        for event in events:
            slug = build_event_slug(event)
            lastmod = event.updated_at.strftime('%Y-%m-%dT%H:%M:%SZ') if event.updated_at else now_iso
            is_upcoming = event.end >= now if event.end else False
            urls.append({
                'loc': f"{CANONICAL_SITE_URL}/events/{slug}",
                'lastmod': lastmod,
                'changefreq': 'daily' if is_upcoming else 'monthly',
                'priority': '0.8' if is_upcoming else '0.5',
            })

        lines = [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ]
        for item in urls:
            lines.append('  <url>')
            lines.append(f"    <loc>{escape(item['loc'])}</loc>")
            lines.append(f"    <lastmod>{escape(item['lastmod'])}</lastmod>")
            lines.append(f"    <changefreq>{escape(item['changefreq'])}</changefreq>")
            lines.append(f"    <priority>{escape(item['priority'])}</priority>")
            lines.append('  </url>')
        lines.append('</urlset>')

        xml_content = '\n'.join(lines)
        cache.set(cache_key, xml_content, timeout=3600)
        resp = HttpResponse(xml_content, content_type='application/xml; charset=utf-8')
        resp['Cache-Control'] = 'public, max-age=300, stale-while-revalidate=600'
        return resp
