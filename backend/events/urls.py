from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import EventViewSet
from .public_views import PublicEventListView, PublicEventDetailView, SitemapXMLView

router = DefaultRouter()
router.register(r'', EventViewSet, basename='event')

urlpatterns = [
    path('public/', PublicEventListView.as_view(), name='public-event-list'),
    path('public/<str:slug>/', PublicEventDetailView.as_view(), name='public-event-detail'),
    path('sitemap.xml', SitemapXMLView.as_view(), name='events-sitemap'),
    path('', include(router.urls)),
]
