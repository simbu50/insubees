-- =============================================================================
-- 0002 — Download/share count rollups + scheduled publishing
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Keep creatives.download_count / share_count in sync from render_events.
-- Runs as the row is inserted; cheap and always consistent (no nightly job).
-- -----------------------------------------------------------------------------
create or replace function bump_creative_counts() returns trigger as $$
begin
  if new.creative_id is null then
    return new;
  end if;

  if new.action like 'download%' then
    update creatives set download_count = download_count + 1
      where id = new.creative_id;
  elsif new.action like 'share%' then
    update creatives set share_count = share_count + 1
      where id = new.creative_id;
  end if;

  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists trg_render_counts on render_events;
create trigger trg_render_counts
  after insert on render_events
  for each row execute function bump_creative_counts();

-- -----------------------------------------------------------------------------
-- Publish scheduled creatives whose publish_at has passed.
-- Called by /api/cron/publish (service role) or a Supabase scheduled job.
-- Returns the number of rows published.
-- -----------------------------------------------------------------------------
create or replace function publish_due_creatives() returns integer as $$
declare
  affected integer;
begin
  update creatives
     set status = 'published'
   where status = 'scheduled'
     and publish_at is not null
     and publish_at <= now();
  get diagnostics affected = row_count;
  return affected;
end;
$$ language plpgsql security definer set search_path = public;

-- -----------------------------------------------------------------------------
-- Reminders for upcoming policy renewals (idempotent helper used by cron).
-- Creates a reminder 15 days before renewal if one doesn't already exist.
-- -----------------------------------------------------------------------------
create or replace function generate_renewal_reminders() returns integer as $$
declare
  affected integer;
begin
  insert into reminders (agent_id, policy_id, title, due_at)
  select p.agent_id,
         p.id,
         'Policy ' || coalesce(p.policy_number, '') || ' renewal due',
         (p.renewal_date - interval '15 days')
    from policies p
   where p.renewal_date is not null
     and p.status = 'active'
     and p.renewal_date between current_date and current_date + interval '30 days'
     and not exists (
       select 1 from reminders r
        where r.policy_id = p.id and r.is_done = false
     );
  get diagnostics affected = row_count;
  return affected;
end;
$$ language plpgsql security definer set search_path = public;
