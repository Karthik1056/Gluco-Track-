CREATE TABLE IF NOT EXISTS doctor_patients (
  doctor_id   BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  patient_id  BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (doctor_id, patient_id),
  CHECK (doctor_id <> patient_id)
);

CREATE INDEX IF NOT EXISTS idx_doctor_patients_patient
  ON doctor_patients (patient_id);
