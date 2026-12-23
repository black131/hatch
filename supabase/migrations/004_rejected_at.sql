-- İk-Mete: ret e-postası gönderildiğinde adayın üzerine işaret konur.
alter table candidates add column if not exists rejected_at timestamptz;
