-- Topluluk konsensusu: katkı metninin normalize hash'i (eski satırlarda NULL kalır; kod anlık hesaplar)
ALTER TABLE contributions ADD COLUMN norm_hash TEXT;
CREATE INDEX idx_contributions_barcode_norm_hash ON contributions (barcode, norm_hash);
