"""
URL configuration for ceal_calendar project.
"""
from django.contrib import admin
from django.urls import path, include
from events.public_views import SitemapXMLView

urlpatterns = [
    path('hq-admin/', admin.site.urls),
    path('sitemap.xml', SitemapXMLView.as_view(), name='sitemap'),
    path('api/auth/', include('accounts.urls')),
    path('api/clubs/', include('clubs.urls')),
    path('api/events/', include('events.urls')),
]
