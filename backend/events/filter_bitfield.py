import uuid
from django.core.cache import cache
from clubs.models import Club


def get_ordered_club_ids():
    """
    Return all Club IDs sorted ascending, cached in Redis under clubs_cache_version.
    Sorting by ID guarantees deterministic bit positions that match the frontend
    and remain stable when new clubs are added.
    """
    version = cache.get('clubs_cache_version')
    if not version:
        version = str(uuid.uuid4())
        cache.set('clubs_cache_version', version, timeout=None)

    cache_key = f"clubs_ordered_ids_{version}"
    ordered_ids = cache.get(cache_key)
    if ordered_ids is None:
        ordered_ids = list(Club.objects.order_by('id').values_list('id', flat=True))
        cache.set(cache_key, ordered_ids, timeout=86400)

    return ordered_ids


def encode_filter_bitfield(selected_ids, ordered_ids=None):
    """
    Encode selected club IDs into a base-10 integer string using bitwise OR.
    Returns None when all clubs are selected or when no clubs exist.
    """
    if ordered_ids is None:
        ordered_ids = get_ordered_club_ids()
    if not ordered_ids:
        return None

    selected_set = set(selected_ids)
    valid_count = 0
    bitfield = 0

    for idx, club_id in enumerate(ordered_ids):
        if club_id in selected_set:
            bitfield |= (1 << idx)
            valid_count += 1

    if valid_count == len(ordered_ids):
        return None

    return str(bitfield)


def decode_filter_bitfield(filters_param, ordered_ids=None):
    """
    Decode a non-negative base-10 integer string into a list of Club IDs.
    Returns:
      - None if filters_param is missing or invalid (caller should not apply bitfield filter)
      - [] if filters_param == '0' (no clubs selected)
      - list[int] of matching Club IDs
    """
    if filters_param is None:
        return None

    trimmed = str(filters_param).strip()
    if not trimmed.isdigit():
        return None

    if ordered_ids is None:
        ordered_ids = get_ordered_club_ids()

    bitfield = int(trimmed)
    return [
        club_id
        for idx, club_id in enumerate(ordered_ids)
        if (bitfield & (1 << idx)) != 0
    ]
