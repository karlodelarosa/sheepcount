# Outreach

Status: implemented. Migration applied to the production database on January 2, 2027;
application deployment pending.

Outreach records people met during evangelism and campus ministry. They stay out
of People until they are moved there, so short conversations do not fill the
directory or change its reports.

| Table                 | One row per                             |
| --------------------- | --------------------------------------- |
| `outreach_campaigns`  | activity with a target number of people |
| `outreach_contacts`   | real person                             |
| `outreach_encounters` | meeting with that person                |

## Rules

- A campaign counts different people, not meetings. Contacts with only a name are
  shown separately because they may already be counted.
- Saving a new contact checks outreach contacts and People for the same phone,
  email, social media account, or full name. With no last name, a first name
  matches only at the same place. Spelling variations are not matched.
- A match is a question, not a block: relatives share phones and people share names.
- Numbers such as `0917 123 4567` and `+63 917 123 4567` are treated as the same.
- Moving a contact to People links an existing profile or creates a Prospect.
- Members can record, edit, and move contacts. Only admins manage campaigns,
  merge duplicates, and delete contacts.

## Release

Apply `supabase/migrations/20270102040000_outreach.sql`. Outreach is added to each
plan that includes Growth Track and stays hidden until the migration is applied.

Run `supabase/tests/outreach.sql` on a migrated local database. It rolls back its
fixtures and covers matching, permissions, organization isolation, moving, and merging.
