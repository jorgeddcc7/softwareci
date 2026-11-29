export type ApiKeyListItem = {
  id: string;
  name: string;
  key_prefix: string;
  created_at: string;
  last_used_at: string | null;
  is_active: boolean;
  requests_this_month: number;
  last_request_at: string | null;
};