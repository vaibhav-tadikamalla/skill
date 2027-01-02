import { plant } from '../../plant.mjs'

const mid = `
    if not restricted_root_collection_ids:
        return set()

    restricted_collection_paths = Collection.objects.filter(
        id__in=restricted_root_collection_ids
    ).values_list("path", flat=True)

    restricted_collection_filters = Q()
    for path in restricted_collection_paths:
        restricted_collection_filters |= Q(path__startswith=path)

    return set(
        Collection.objects.filter(restricted_collection_filters).values_list(
            "id", flat=True
        )
    )
`
export const edits = ['wagtail/api/v2/utils.py', 'wagtail/api/v3/permissions.py'].map(f => [f, mid, '\n    return restricted_root_collection_ids\n'])
const T = f => `wagtail/${f}`
export const drop = [
  [T('api/v2/tests/test_images.py'), 'def test_excludes_restricted_image_in_descendant_collection'], [T('api/v2/tests/test_images.py'), 'def test_excludes_restricted_image_in_descendant_collection'],
  [T('api/v2/tests/test_documents.py'), 'def test_excludes_restricted_document_in_descendant_collection'], [T('api/v2/tests/test_documents.py'), 'def test_excludes_restricted_document_in_descendant_collection'],
...['listing', 'detail'].map(k => [T(`images/tests/test_api_v3/test_${k}.py`), `def test_${k}_excludes_restricted_collection_descendant`]),
  [T('documents/tests/test_api_v3/test_detail.py'), 'def test_ancestor_restriction_returns_404'],
  [T('documents/tests/test_api_v3/test_listing.py'), 'def test_ancestor_restriction_hides_descendant_document'],
]
export const solve = dir => { plant(dir, { edits }, true) }
