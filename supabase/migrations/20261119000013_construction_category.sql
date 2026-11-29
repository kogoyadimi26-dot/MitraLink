-- Construction materials category (Bahan bangunan).
--
-- The commission rate of 2.5% (250 basis points) is a PLACEHOLDER inside the 1.5% to 3% range in
-- docs/business-model.md. The founder has not confirmed it. To change it later, update the row with a new
-- migration; the categories_audit trigger records every rate change.
insert into public.categories (id, name, restricted, rate_bp)
values ('construction', 'Bahan bangunan', false, 250)
on conflict (id) do nothing;
