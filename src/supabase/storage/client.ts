import { createSupabaseClient } from "../client";
import { v4 as uuidv4 } from "uuid";
import imageCompression from "browser-image-compression";

function getClient() {
  return createSupabaseClient();
}

export async function uploadImage({
  file,
  bucket,
  userId,
}: {
  file: File;
  bucket: string;
  userId: String;
}) {
  try {
    const supabase = getClient();

    // Compressão
    file = await imageCompression(file, { maxSizeMB: 1 });

    const extension = file.name.split(".").pop();
    const path = `perfil/${uuidv4()}.${extension}`;

    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path, file);

    if (error) {
      console.error(error);
      return { error: "Falha ao enviar a imagem" };
    }

    const imageUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;

    // UPDATE NA TABELA usuario
    const { error: updateError } = await supabase
      .from("usuario")
      .update({ foto_perfil: imageUrl })
      .eq("id", userId);

    if (updateError) return { error: "Falha ao salvar a URL no banco" };

    return { imageUrl, error: "" };
  } catch (err: any) {
    return { error: err.message };
  }
}
