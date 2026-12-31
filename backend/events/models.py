import uuid
from django.db import models
from django.conf import settings
from django.db.models.signals import post_save, post_delete, m2m_changed
from django.dispatch import receiver
from django.core.cache import cache
from clubs.models import Club
class Event(models.Model):
    """
    Event model with full datetime support and location
    Supports overlapping events at different locations
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    
    # Full datetime support (not just dates)
    start = models.DateTimeField()
    end = models.DateTimeField()
    
    # Location support for overlapping events
    location = models.CharField(max_length=255, help_text="Event location (e.g., 'CS Lab 2', 'Main Auditorium')")

    # Optional external links
    website_url = models.URLField(max_length=500, blank=True, default='')
    registration_url = models.URLField(max_length=500, blank=True, default='')
    
    # Relations
    club = models.ForeignKey(Club, on_delete=models.CASCADE, related_name='events')
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='created_events')
    updated_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='updated_events')
    collaborating_clubs = models.ManyToManyField(
        Club,
        blank=True,
        related_name='collaborated_events',
        help_text='Other clubs co-organizing this event'
    )
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['start']
        indexes = [
            models.Index(fields=['start', 'end']),
            models.Index(fields=['club', 'created_at']),
        ]
    
    def __str__(self):
        return f"{self.title} ({self.club.name}) - {self.start.strftime('%Y-%m-%d %H:%M')}"


class DeletedEventLog(models.Model):
    """
    Log of deleted events to notify users about cancellations.
    """
    title = models.CharField(max_length=255)
    club_name = models.CharField(max_length=255)
    start = models.DateTimeField()
    end = models.DateTimeField()
    event_created_at = models.DateTimeField()
    deleted_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-deleted_at']
        
    def __str__(self):
        return f"Deleted: {self.title} ({self.club_name})"


@receiver([post_save, post_delete], sender=Event)
def invalidate_event_cache(sender, instance, **kwargs):
    cache.set('events_cache_version', str(uuid.uuid4()), timeout=None)


@receiver([post_save, post_delete], sender=DeletedEventLog)
def invalidate_deleted_event_cache(sender, instance, **kwargs):
    cache.set('events_cache_version', str(uuid.uuid4()), timeout=None)


@receiver(m2m_changed, sender=Event.collaborating_clubs.through)
def invalidate_event_collab_cache(sender, instance, action, **kwargs):
    if action in ('post_add', 'post_remove', 'post_clear'):
        cache.set('events_cache_version', str(uuid.uuid4()), timeout=None)
