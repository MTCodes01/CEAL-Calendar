"""
Tests for the events app: CRUD, permissions, date filtering.
"""
from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework import status
from datetime import timedelta
from accounts.models import User
from clubs.models import Club
from events.models import Event


class EventCRUDTests(TestCase):
    """Test event create, read, update, delete."""

    def setUp(self):
        self.client = APIClient()
        self.club = Club.objects.create(slug='cs', name='CS Club', color='#3B82F6')
        self.other_club = Club.objects.create(slug='ee', name='EE Club', color='#EF4444')
        self.user = User.objects.create_user(
            email='member@example.com',
            username='member',
            password='Pass123!',
            club=self.club,
        )
        self.other_user = User.objects.create_user(
            email='other@example.com',
            username='othermember',
            password='Pass123!',
            club=self.other_club,
        )
        self.client.force_authenticate(user=self.user)
        self.now = timezone.now()

    def _create_event(self, user=None, club=None):
        """Helper to create a test event."""
        return Event.objects.create(
            title='Test Event',
            description='A test event',
            start=self.now + timedelta(hours=1),
            end=self.now + timedelta(hours=2),
            location='CS Lab 1',
            club=club or self.club,
            created_by=user or self.user,
        )

    def test_create_event(self):
        response = self.client.post(reverse('event-list'), {
            'title': 'New Event',
            'description': 'Description',
            'start': (self.now + timedelta(hours=1)).isoformat(),
            'end': (self.now + timedelta(hours=2)).isoformat(),
            'location': 'Main Hall',
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Event.objects.count(), 1)
        event = Event.objects.first()
        self.assertEqual(event.club, self.club)
        self.assertEqual(event.created_by, self.user)

    def test_create_event_without_club(self):
        """Users without a club cannot create events."""
        no_club_user = User.objects.create_user(
            email='noclubuser@example.com',
            username='noclubuser',
            password='Pass123!',
        )
        self.client.force_authenticate(user=no_club_user)
        response = self.client.post(reverse('event-list'), {
            'title': 'New Event',
            'start': (self.now + timedelta(hours=1)).isoformat(),
            'end': (self.now + timedelta(hours=2)).isoformat(),
            'location': 'Main Hall',
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_read_events(self):
        self._create_event()
        response = self.client.get(reverse('event-list'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_update_own_club_event(self):
        event = self._create_event()
        response = self.client.put(
            reverse('event-detail', args=[event.id]),
            {
                'title': 'Updated Title',
                'description': 'Updated',
                'start': event.start.isoformat(),
                'end': event.end.isoformat(),
                'location': 'Updated Location',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        event.refresh_from_db()
        self.assertEqual(event.title, 'Updated Title')

    def test_cannot_update_other_club_event(self):
        event = self._create_event(user=self.other_user, club=self.other_club)
        response = self.client.put(
            reverse('event-detail', args=[event.id]),
            {
                'title': 'Hacked Title',
                'start': event.start.isoformat(),
                'end': event.end.isoformat(),
                'location': 'Hacked',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_delete_own_club_event(self):
        event = self._create_event()
        response = self.client.delete(reverse('event-detail', args=[event.id]))
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(Event.objects.count(), 0)

    def test_cannot_delete_other_club_event(self):
        event = self._create_event(user=self.other_user, club=self.other_club)
        response = self.client.delete(reverse('event-detail', args=[event.id]))
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_superuser_can_edit_any_event(self):
        admin = User.objects.create_superuser(
            email='admin@example.com',
            username='admin',
            password='Admin123!',
        )
        event = self._create_event(user=self.other_user, club=self.other_club)
        self.client.force_authenticate(user=admin)
        response = self.client.put(
            reverse('event-detail', args=[event.id]),
            {
                'title': 'Admin Updated',
                'start': event.start.isoformat(),
                'end': event.end.isoformat(),
                'location': 'Admin Location',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)


class EventValidationTests(TestCase):
    """Test event data validation."""

    def setUp(self):
        self.client = APIClient()
        self.club = Club.objects.create(slug='cs', name='CS Club', color='#3B82F6')
        self.user = User.objects.create_user(
            email='member@example.com',
            username='member',
            password='Pass123!',
            club=self.club,
        )
        self.client.force_authenticate(user=self.user)
        self.now = timezone.now()

    def test_end_before_start_rejected(self):
        response = self.client.post(reverse('event-list'), {
            'title': 'Bad Event',
            'start': (self.now + timedelta(hours=2)).isoformat(),
            'end': (self.now + timedelta(hours=1)).isoformat(),
            'location': 'Lab',
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class EventFilteringTests(TestCase):
    """Test date range and club filtering."""

    def setUp(self):
        self.client = APIClient()
        self.club1 = Club.objects.create(slug='cs', name='CS Club', color='#3B82F6')
        self.club2 = Club.objects.create(slug='ee', name='EE Club', color='#EF4444')
        self.user = User.objects.create_user(
            email='member@example.com',
            username='member',
            password='Pass123!',
            club=self.club1,
        )
        self.client.force_authenticate(user=self.user)
        self.now = timezone.now()

        # Create events in different time ranges
        Event.objects.create(
            title='Past Event', start=self.now - timedelta(days=10),
            end=self.now - timedelta(days=9), location='Room 1',
            club=self.club1, created_by=self.user,
        )
        Event.objects.create(
            title='Current Event', start=self.now - timedelta(hours=1),
            end=self.now + timedelta(hours=1), location='Room 2',
            club=self.club1, created_by=self.user,
        )
        Event.objects.create(
            title='Future Event', start=self.now + timedelta(days=10),
            end=self.now + timedelta(days=11), location='Room 3',
            club=self.club2, created_by=self.user,
        )

    def test_filter_by_date_range(self):
        start = (self.now - timedelta(days=1)).isoformat()
        end = (self.now + timedelta(days=1)).isoformat()
        response = self.client.get(reverse('event-list'), {'start': start, 'end': end})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # Should only include the current event
        titles = [e['title'] for e in (response.data if isinstance(response.data, list) else response.data.get('results', []))]
        self.assertIn('Current Event', titles)
        self.assertNotIn('Past Event', titles)

    def test_filter_by_club(self):
        response = self.client.get(reverse('event-list'), {'clubs': str(self.club2.id)})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        results = response.data if isinstance(response.data, list) else response.data.get('results', [])
        for event in results:
            self.assertEqual(event['club']['id'], self.club2.id)


class MainClubRoleTests(TestCase):
    """
    Test that main-club role users can manage events for their club
    AND all direct sub-clubs, while still being blocked from other clubs.
    """

    def setUp(self):
        self.client = APIClient()
        # Main club
        self.main_club = Club.objects.create(slug='cs', name='CS Club', color='#3B82F6')
        # Sub-club of main_club
        self.sub_club = Club.objects.create(
            slug='cs-ai', name='CS AI Sub-club', color='#8B5CF6',
            parent=self.main_club
        )
        # Completely unrelated club
        self.other_club = Club.objects.create(slug='ee', name='EE Club', color='#EF4444')

        # Main-club role user (club set, sub_club is null)
        self.main_user = User.objects.create_user(
            email='mainuser@example.com',
            username='mainuser',
            password='Pass123!',
            club=self.main_club,
        )
        # Sub-club role user
        self.sub_user = User.objects.create_user(
            email='subuser@example.com',
            username='subuser',
            password='Pass123!',
            club=self.main_club,
            sub_club=self.sub_club,
        )
        # Unrelated club user
        self.other_user = User.objects.create_user(
            email='other@example.com',
            username='other',
            password='Pass123!',
            club=self.other_club,
        )

        self.client.force_authenticate(user=self.main_user)
        self.now = timezone.now()

    def _create_event(self, club, user=None):
        return Event.objects.create(
            title='Test Event',
            description='A test event',
            start=self.now + timedelta(hours=1),
            end=self.now + timedelta(hours=2),
            location='Room 1',
            club=club,
            created_by=user or self.main_user,
        )

    # --- Create ---

    def test_main_club_can_create_event_for_main_club(self):
        """Main-club user can create an event that goes to their main club."""
        response = self.client.post(reverse('event-list'), {
            'title': 'Main Club Event',
            'start': (self.now + timedelta(hours=1)).isoformat(),
            'end': (self.now + timedelta(hours=2)).isoformat(),
            'location': 'Main Hall',
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        event = Event.objects.get(pk=response.data['id'])
        self.assertEqual(event.club, self.main_club)

    def test_main_club_can_create_event_for_sub_club(self):
        """Main-club user can create an event targeting a direct sub-club via club_id."""
        response = self.client.post(reverse('event-list'), {
            'title': 'Sub-club Event',
            'start': (self.now + timedelta(hours=1)).isoformat(),
            'end': (self.now + timedelta(hours=2)).isoformat(),
            'location': 'Sub Lab',
            'club_id': self.sub_club.id,
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        event = Event.objects.get(pk=response.data['id'])
        self.assertEqual(event.club, self.sub_club)

    def test_main_club_cannot_create_event_for_unrelated_club(self):
        """Main-club user cannot create an event for a completely different club."""
        response = self.client.post(reverse('event-list'), {
            'title': 'Hack Event',
            'start': (self.now + timedelta(hours=1)).isoformat(),
            'end': (self.now + timedelta(hours=2)).isoformat(),
            'location': 'Hack Hall',
            'club_id': self.other_club.id,
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    # --- Update ---

    def test_main_club_can_edit_own_club_event(self):
        """Main-club user can edit events belonging to their main club."""
        event = self._create_event(self.main_club)
        response = self.client.patch(
            reverse('event-detail', args=[event.id]),
            {'title': 'Updated Main Event'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_main_club_can_edit_sub_club_event(self):
        """Main-club user can edit events belonging to their direct sub-club."""
        event = self._create_event(self.sub_club, user=self.sub_user)
        response = self.client.patch(
            reverse('event-detail', args=[event.id]),
            {'title': 'Updated Sub Event'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        event.refresh_from_db()
        self.assertEqual(event.title, 'Updated Sub Event')

    def test_main_club_cannot_edit_unrelated_club_event(self):
        """Main-club user cannot edit events of a completely different club."""
        event = self._create_event(self.other_club, user=self.other_user)
        response = self.client.patch(
            reverse('event-detail', args=[event.id]),
            {'title': 'Hacked'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    # --- Delete ---

    def test_main_club_can_delete_own_club_event(self):
        """Main-club user can delete events belonging to their main club."""
        event = self._create_event(self.main_club)
        response = self.client.delete(reverse('event-detail', args=[event.id]))
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

    def test_main_club_can_delete_sub_club_event(self):
        """Main-club user can delete events belonging to their direct sub-club."""
        event = self._create_event(self.sub_club, user=self.sub_user)
        response = self.client.delete(reverse('event-detail', args=[event.id]))
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Event.objects.filter(pk=event.id).exists())

    def test_main_club_cannot_delete_unrelated_club_event(self):
        """Main-club user cannot delete events of a completely different club."""
        event = self._create_event(self.other_club, user=self.other_user)
        response = self.client.delete(reverse('event-detail', args=[event.id]))
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    # --- Sub-club role boundary ---

    def test_sub_club_role_cannot_edit_main_club_event(self):
        """Sub-club role user cannot edit events of the parent main club."""
        event = self._create_event(self.main_club)
        self.client.force_authenticate(user=self.sub_user)
        response = self.client.patch(
            reverse('event-detail', args=[event.id]),
            {'title': 'Overreach Attempt'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)


class PublicEventAndSitemapTests(TestCase):
    """Test public event endpoints, privacy guarantees, and XML sitemap."""

    def setUp(self):
        self.client = APIClient()
        self.club = Club.objects.create(
            slug='foss',
            name='FOSS CEAL',
            color='#2563EB',
            sender_email='private-club@ceal.in',
        )
        self.user = User.objects.create_user(
            email='private-user@ceal.in',
            username='privateuser',
            password='Pass123!',
            club=self.club,
        )
        self.now = timezone.now()
        self.upcoming_event = Event.objects.create(
            title='FOSS Hackathon',
            description='Annual open source hackathon at CEAL',
            start=self.now + timedelta(days=2),
            end=self.now + timedelta(days=2, hours=5),
            location='Main Auditorium',
            club=self.club,
            created_by=self.user,
        )
        self.past_event = Event.objects.create(
            title='Linux Install Fest',
            description='Past workshop',
            start=self.now - timedelta(days=10),
            end=self.now - timedelta(days=10, hours=-3),
            location='CS Lab 1',
            club=self.club,
            created_by=self.user,
        )

    def test_public_upcoming_events_excludes_private_fields(self):
        response = self.client.get(reverse('public-event-list'), {'upcoming': 'true'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        results = response.data['results']
        self.assertEqual(len(results), 1)
        item = results[0]
        self.assertEqual(item['title'], 'FOSS Hackathon')
        self.assertNotIn('created_by', item)
        self.assertNotIn('created_by_email', item)
        self.assertNotIn('sender_email', item['club'])

    def test_public_event_detail_by_slug(self):
        from events.serializers import build_event_slug
        slug = build_event_slug(self.upcoming_event)
        response = self.client.get(reverse('public-event-detail', args=[slug]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['event']['title'], 'FOSS Hackathon')
        self.assertEqual(len(response.data['related_events']), 1)
        self.assertEqual(response.data['related_events'][0]['title'], 'Linux Install Fest')

    def test_sitemap_xml_contains_public_pages_and_excludes_login(self):
        response = self.client.get(reverse('sitemap'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('application/xml', response['Content-Type'])
        content = response.content.decode('utf-8')
        self.assertIn('<urlset', content)
        self.assertIn('/events/', content)
        self.assertNotIn('/login', content)
        self.assertNotIn('/hq-admin', content)

    def test_public_events_pagination_metadata(self):
        response = self.client.get(reverse('public-event-list'), {'page': '1', 'page_size': '1'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['count'], 2)
        self.assertEqual(response.data['page'], 1)
        self.assertEqual(response.data['limit'], 1)
        self.assertEqual(response.data['total_pages'], 2)
        self.assertEqual(len(response.data['results']), 1)

    def test_create_event_with_optional_website_and_registration_links(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post(reverse('event-list'), {
            'title': 'Workshop with Links',
            'description': 'Hands-on session',
            'start': (self.now + timedelta(days=3)).isoformat(),
            'end': (self.now + timedelta(days=3, hours=2)).isoformat(),
            'location': 'CS Lab 2',
            'website_url': 'https://foss.ceal.in/',
            'registration_url': 'https://foss.ceal.in/register',
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['website_url'], 'https://foss.ceal.in/')
        self.assertEqual(response.data['registration_url'], 'https://foss.ceal.in/register')

    def test_updating_only_links_or_collabs_preserves_updated_at(self):
        other_club = Club.objects.create(slug='ieee', name='IEEE CEAL', color='#059669')
        past_time = self.now - timedelta(hours=30)
        Event.objects.filter(pk=self.upcoming_event.pk).update(
            created_at=past_time,
            updated_at=past_time,
        )
        self.upcoming_event.refresh_from_db()

        self.client.force_authenticate(user=self.user)
        response = self.client.patch(
            reverse('event-detail', args=[self.upcoming_event.id]),
            {
                'website_url': 'https://foss.ceal.in/',
                'registration_url': 'https://foss.ceal.in/register',
                'collaborating_club_ids': [other_club.id],
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.upcoming_event.refresh_from_db()
        self.assertEqual(self.upcoming_event.updated_at, past_time)

        # Updating a core field (e.g. title) should bump updated_at
        response2 = self.client.patch(
            reverse('event-detail', args=[self.upcoming_event.id]),
            {'title': 'FOSS Hackathon Updated'},
            format='json',
        )
        self.assertEqual(response2.status_code, status.HTTP_200_OK)
        self.upcoming_event.refresh_from_db()
        self.assertGreater(self.upcoming_event.updated_at, past_time)




