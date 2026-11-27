-- ============================================================
-- PASSO 5 — Bairro do candidato
-- Grupo Limpservice — App Avaliação Curricular
-- ============================================================
-- Só é necessário em bancos criados antes de 11/2026: o
-- 01_tabelas.sql atual já cria a coluna. Pode rodar mais de uma vez.
-- Candidaturas anteriores ficam com bairro vazio (NULL).
-- ============================================================

ALTER TABLE "Candidatura" ADD COLUMN IF NOT EXISTS "bairro" TEXT;
