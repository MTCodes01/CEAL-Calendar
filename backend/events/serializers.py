from django.utils.text import slugify
from rest_framework import serializers
from .models import Event
from clubs.models import Club
from clubs.serializers import ClubSerializer


def build_event_slug(event):
    """Build a deterministic, SEO-friendly URL slug without modifying DB schema."""
    base = slugify(event.title)[:60].strip('-') or 'event'
    short_id = str(event.id).split('-')[0]
    return f"{base}-{short_id}"


class PublicClubSerializer(serializers.ModelSerializer):
    """Public-safe club representation (excludes sender_email and credentials)."""
    parent_name = serializers.ReadOnlyField(source='parent.name')

    class Meta:
        model = Club
        fields = ['id', 'slug', 'name', 'color', 'parent', 'parent_name']


class PublicEventSerializer(serializers.ModelSerializer):
    """
    Public-safe Event serializer for unauthenticated landing/event pages.
    Excludes personal user identifiers (created_by, created_by_email) and private club fields.
    """
    slug = serializers.SerializerMethodField()
    club = PublicClubSerializer(read_only=True)
    collaborating_clubs = PublicClubSerializer(many=True, read_only=True)
    organizer = serializers.CharField(source='club.name', read_only=True)

    class Meta:
        model = Event
        fields = [
            'id', 'slug', 'title', 'description', 'start', 'end', 'location',
            'website_url', 'registration_url',
            'club', 'organizer', 'collaborating_clubs', 'created_at', 'updated_at'
        ]

    def get_slug(self, obj):
        return build_event_slug(obj)


class EventSerializer(serializers.ModelSerializer):
    """
    Serializer for Event model (read + update).
    collaborating_club_ids is accepted on writes; collaborating_clubs is the
    nested read representation.
    """
    club = ClubSerializer(read_only=True)
    collaborating_clubs = ClubSerializer(many=True, read_only=True)
    collaborating_club_ids = serializers.ListField(
        child=serializers.IntegerField(),
        required=False,
        write_only=True,
        default=list
    )
    created_by_email = serializers.EmailField(source='created_by.email', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    
    class Meta:
        model = Event
        fields = [
            'id', 'title', 'description', 'start', 'end', 'location',
            'website_url', 'registration_url',
            'club', 'collaborating_clubs', 'collaborating_club_ids',
            'created_by', 'created_by_email', 'created_by_name',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'club', 'collaborating_clubs', 'created_by', 'created_at', 'updated_at']
    
    def get_created_by_name(self, obj):
        return f"{obj.created_by.first_name} {obj.created_by.last_name}".strip() or obj.created_by.username
    
    def validate(self, data):
        """
        Validate that end time is after start time
        """
        if data.get('end') and data.get('start'):
            if data['end'] <= data['start']:
                raise serializers.ValidationError({
                    "end": "End time must be after start time."
                })
        
        # Validate collaborating clubs
        collaborating_ids = data.get('collaborating_club_ids')
        if collaborating_ids is not None:
            self._validate_collaborating_clubs(collaborating_ids)
            
        return data

    def _validate_collaborating_clubs(self, club_ids):
        """
        Verify that the provided club IDs exist.
        Collaboration is open to any existing club.
        """
        from clubs.models import Club
        existing_ids = set(Club.objects.filter(pk__in=club_ids).values_list('id', flat=True))
        
        for cid in club_ids:
            if cid not in existing_ids:
                raise serializers.ValidationError({
                    "collaborating_club_ids": f"Club with ID {cid} does not exist."
                })


class EventCreateSerializer(serializers.ModelSerializer):
    """
    Serializer for creating events.
    club is auto-filled from user, but main-club users may optionally supply
    club_id to target one of their sub-clubs.
    collaborating_club_ids is an optional list of club PKs to add as collaborators.
    """
    club_id = serializers.IntegerField(required=False, write_only=True)
    collaborating_club_ids = serializers.ListField(
        child=serializers.IntegerField(),
        required=False,
        write_only=True
    )

    class Meta:
        model = Event
        fields = ['title', 'description', 'start', 'end', 'location', 'website_url', 'registration_url', 'club_id', 'collaborating_club_ids']
    
    def validate(self, data):
        """
        Validate that end time is after start time
        """
        if data['end'] <= data['start']:
            raise serializers.ValidationError({
                "end": "End time must be after start time."
            })
            
        # Validate collaborating clubs
        collaborating_ids = data.get('collaborating_club_ids')
        if collaborating_ids is not None:
            self._validate_collaborating_clubs(collaborating_ids)
            
        return data

    def _validate_collaborating_clubs(self, club_ids):
        """
        Verify that the provided club IDs exist.
        Collaboration is open to any existing club.
        """
        from clubs.models import Club
        existing_ids = set(Club.objects.filter(pk__in=club_ids).values_list('id', flat=True))
        
        for cid in club_ids:
            if cid not in existing_ids:
                raise serializers.ValidationError({
                    "collaborating_club_ids": f"Club with ID {cid} does not exist."
                })
