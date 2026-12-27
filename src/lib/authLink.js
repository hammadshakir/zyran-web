// Reads what an email link (confirm account / reset password) put in the address bar.
// Must be imported BEFORE the Supabase client is created: the client clears the URL itself.
//
// Two link styles are supported:
//   1. Our own email templates:  /reset-password?token_hash=...&type=recovery
//   2. Supabase default links:   /reset-password#access_token=...&type=recovery
const read = () => {
  const { search, hash, pathname } = window.location
  const query = new URLSearchParams(search)
  const fragment = new URLSearchParams(hash.replace(/^#/, ''))
  const tokenHash = query.get('token_hash')

  const link = {
    tokenHash,
    type: query.get('type') || fragment.get('type'),
    failed: Boolean(fragment.get('error_code') || fragment.get('error_description')),
  }

  // The token works once, so don't leave it in the address bar or browser history.
  if (tokenHash) window.history.replaceState(window.history.state, '', pathname)
  return link
}

export const authLink = read()
export const isRecoveryLink = authLink.type === 'recovery' || (authLink.failed && window.location.pathname === '/reset-password')
