CREATE OR REPLACE FUNCTION public.get_campaign_people(_campaign_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _client_id uuid;
  _agency_id uuid;
  _result jsonb;
BEGIN
  IF NOT public.is_admin_or_master(auth.uid()) THEN
    RAISE EXCEPTION 'Acesso restrito a Admin e Master';
  END IF;

  SELECT c.client_id, cl.agency_id INTO _client_id, _agency_id
  FROM campaigns c LEFT JOIN clients cl ON cl.id = c.client_id
  WHERE c.id = _campaign_id;

  WITH src AS (
    SELECT uca.user_id, 'campanha'::text AS level, uca.category_id, NULL::boolean AS can_edit, uca.suspended, uca.created_at
      FROM user_campaign_access uca WHERE uca.campaign_id = _campaign_id
    UNION ALL
    SELECT uca.user_id, 'cliente', uca.category_id, uca.can_edit, uca.suspended, uca.created_at
      FROM user_client_access uca WHERE _client_id IS NOT NULL AND uca.client_id = _client_id
    UNION ALL
    SELECT uaa.user_id, 'agencia', uaa.category_id, uaa.can_edit, uaa.suspended, uaa.created_at
      FROM user_agency_access uaa WHERE _agency_id IS NOT NULL AND uaa.agency_id = _agency_id
  ),
  roles AS (
    SELECT user_id,
      CASE WHEN bool_or(role = 'admin') THEN 'admin' ELSE 'master' END AS global_role
    FROM user_roles WHERE role IN ('admin','master') GROUP BY user_id
  ),
  uids AS (SELECT user_id FROM src UNION SELECT user_id FROM roles),
  people AS (
    SELECT jsonb_build_object(
      'user_id', u.user_id,
      'display_name', p.display_name, 'nickname', p.nickname, 'company', p.company,
      'job_title', p.job_title, 'phone', p.phone, 'avatar_url', p.avatar_url,
      'approval_status', p.approval_status, 'last_seen_at', p.last_seen_at,
      'first_login_at', p.first_login_at,
      'global_role', r.global_role,
      'sources', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'level', s.level, 'category_id', s.category_id, 'category_name', pc.name,
          'category_color', pc.color, 'can_edit', s.can_edit, 'suspended', COALESCE(s.suspended,false),
          'created_at', s.created_at) ORDER BY s.level, s.created_at)
        FROM src s LEFT JOIN permission_categories pc ON pc.id = s.category_id
        WHERE s.user_id = u.user_id), '[]'::jsonb)
    ) AS j
    FROM uids u
    LEFT JOIN profiles p ON p.user_id = u.user_id
    LEFT JOIN roles r ON r.user_id = u.user_id
  ),
  act AS (
    SELECT user_id, CASE WHEN user_id IS NULL THEN actor_name END AS actor_name, action AS module, count(*) AS total, max(created_at) AS last_at
      FROM campaign_activity_log WHERE campaign_id = _campaign_id
      GROUP BY user_id, CASE WHEN user_id IS NULL THEN actor_name END, action
    UNION ALL
    SELECT user_id, NULL, module, count(*), max(created_at)
      FROM activity_logs WHERE campaign_id = _campaign_id
      GROUP BY user_id, module
  )
  SELECT jsonb_build_object(
    'people', COALESCE((SELECT jsonb_agg(j) FROM people), '[]'::jsonb),
    'activity', COALESCE((SELECT jsonb_agg(jsonb_build_object(
        'user_id', user_id, 'actor_name', actor_name, 'module', module, 'total', total, 'last_at', last_at)) FROM act), '[]'::jsonb)
  ) INTO _result;

  RETURN _result;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_campaign_people(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_campaign_people(uuid) TO authenticated, service_role;
COMMENT ON FUNCTION public.get_campaign_people(uuid) IS 'Read-only people/access listing. Guard is inside (is_admin_or_master). Must keep EXECUTE for authenticated; do not revoke in security fixes.';