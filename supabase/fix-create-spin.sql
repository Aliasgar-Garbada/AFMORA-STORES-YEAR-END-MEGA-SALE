-- Run this in Supabase SQL Editor to fix existing projects.
-- It replaces gen_random_bytes() with gen_random_uuid(), which is available by default.
create or replace function public.create_spin(
  p_name text,
  p_mobile text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  c customers%rowtype;
  n bigint;
  p text;
  s spins%rowtype;
  code text;
  valid date;
  roll numeric;
begin
  if p_name is null or length(trim(p_name)) < 2 then
    raise exception 'Please enter your name.';
  end if;

  if p_mobile !~ '^[0-9]{10}$' then
    raise exception 'Enter a valid 10-digit mobile number.';
  end if;

  select * into c from customers where mobile = p_mobile;
  if found then
    raise exception 'This mobile number has already participated.';
  end if;

  insert into customers(name, mobile)
  values(trim(p_name), p_mobile)
  returning * into c;

  update campaign_counter
  set current_value = current_value + 1
  where id = true
  returning current_value into n;

  if mod(n, 20) = 0 then
    p = '50% OFF';
  elsif mod(n, 15) = 0 then
    p = 'FREE GIFT';
  else
    roll = random() * 100;
    if roll < 65 then p = '10% OFF';
    elsif roll < 80 then p = '20% OFF';
    elsif roll < 88 then p = '25% OFF';
    elsif roll < 93 then p = '30% OFF';
    else p = '20% OFF ON NEXT PURCHASE';
    end if;
  end if;

  insert into spins(customer_id, spin_number, prize)
  values(c.id, n, p)
  returning * into s;

  code = 'AFMORA' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)) || lpad(n::text, 3, '0');
  valid = current_date + 30;

  insert into coupons(spin_id, customer_id, code, valid_until)
  values(s.id, c.id, code, valid);

  return jsonb_build_object(
    'name', c.name,
    'mobile', c.mobile,
    'spinNumber', n,
    'prize', p,
    'code', code,
    'createdAt', s.created_at,
    'validUntil', to_char(valid, 'DD Mon YYYY'),
    'status', 'Pending'
  );
exception
  when unique_violation then
    raise exception 'This mobile number has already participated.';
end;
$$;

grant execute on function public.create_spin(text, text) to anon, authenticated;
