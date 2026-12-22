-- Run this in Supabase SQL Editor.
-- This removes coupon and QR generation. Only customer, mobile, spin and prize are stored.
create or replace function public.create_spin(p_name text, p_mobile text)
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
  roll numeric;
begin
  if p_name is null or length(trim(p_name)) < 2 then
    raise exception 'Please enter the customer name.';
  end if;
  if p_mobile !~ '^[0-9]{10}$' then
    raise exception 'Enter a valid 10-digit mobile number.';
  end if;
  select * into c from customers where mobile = p_mobile;
  if found then
    raise exception 'This mobile number has already participated.';
  end if;
  insert into customers(name, mobile) values(trim(p_name), p_mobile) returning * into c;
  update campaign_counter set current_value = current_value + 1 where id = true returning current_value into n;
  if mod(n, 20) = 0 then p = '50% OFF';
  elsif mod(n, 15) = 0 then p = 'FREE GIFT';
  else
    roll = random() * 100;
    if roll < 65 then p = '10% OFF';
    elsif roll < 80 then p = '20% OFF';
    elsif roll < 88 then p = '25% OFF';
    elsif roll < 93 then p = '30% OFF';
    else p = '20% OFF ON NEXT PURCHASE';
    end if;
  end if;
  insert into spins(customer_id, spin_number, prize) values(c.id, n, p) returning * into s;
  return jsonb_build_object('name', c.name, 'mobile', c.mobile, 'spinNumber', n, 'prize', p, 'createdAt', s.created_at);
exception when unique_violation then
  raise exception 'This mobile number has already participated.';
end;
$$;

grant execute on function public.create_spin(text, text) to anon, authenticated;

-- Staff dashboard access. The browser sends the staff password to this RPC.
create or replace function public.get_admin_customers(p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_password <> 'admin2026' then
    raise exception 'Invalid staff password.';
  end if;

  return jsonb_build_object(
    'counter', (select current_value from campaign_counter where id = true),
    'records', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', c.name,
        'mobile', c.mobile,
        'spinNumber', s.spin_number,
        'prize', s.prize,
        'createdAt', s.created_at
      ) order by s.spin_number desc)
      from spins s
      join customers c on c.id = s.customer_id
    ), '[]'::jsonb)
  );
end;
$$;

grant execute on function public.get_admin_customers(text) to anon, authenticated;

create or replace function public.delete_all_customer_data(p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare deleted_count integer;
begin
  if p_password <> 'admin2026' then
    raise exception 'Invalid staff password.';
  end if;
  select count(*) into deleted_count from customers;
  delete from coupons where true;
  delete from spins where true;
  delete from customers where true;
  update campaign_counter set current_value = 0 where id = true;
  return jsonb_build_object('deletedCustomers', deleted_count);
end;
$$;

grant execute on function public.delete_all_customer_data(text) to anon, authenticated;
