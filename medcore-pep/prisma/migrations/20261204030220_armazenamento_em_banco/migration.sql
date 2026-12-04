-- CreateTable
CREATE TABLE "StoredBlob" (
    "key" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoredBlob_pkey" PRIMARY KEY ("key")
);

-- Conteúdo de anexo é imutável: sem alteração nem exclusão física.
CREATE OR REPLACE FUNCTION medcore_blob_imutavel() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'Conteúdo de anexo é imutável e não pode ser alterado ou excluído.';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER stored_blob_imutavel BEFORE UPDATE OR DELETE ON "StoredBlob"
  FOR EACH ROW EXECUTE FUNCTION medcore_blob_imutavel();
