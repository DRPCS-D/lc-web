-- Banner de portada en dos formatos: agrega la imagen para celular (600×685).
-- Ejecutar una sola vez en el SQL Editor del proyecto lacosta-web-config (gfpjwvnblglbgiszcwzn).
-- La columna es opcional: los banners sin imagen de celular siguen mostrando la de escritorio.
alter table public.banners add column if not exists imagen_movil text;
