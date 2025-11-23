"use client";
import React, { useState, useRef, useTransition } from "react";
import { Edit, LogOut, Trash2, Check } from "lucide-react";
import Image from "next/image";
import { createSupabaseClient } from "../../../../supabase/client";
import { uploadImage } from "@/supabase/storage/client";

const supabase = createSupabaseClient();

export default function UserProfile() {
    const [isEditing, setIsEditing] = useState(false);
    const [userName, setUserName] = useState("Nome do Usuario");
    const [imageUrl, setImageUrl] = useState<string>("/icon.png");
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    const inputRef = useRef<HTMLInputElement>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);

    const [isPending, startTransition] = useTransition();

    const GREEN_DARK = "#7fa048";
    const GRAY_LIGHT = "#f4f4f4";
    const GRAY_BORDER = "#cccccc";

    const handleEditToggle = (e: React.MouseEvent) => {
        e.preventDefault();
        setIsEditing(!isEditing);
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setSelectedFile(file);
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleClickChangePhoto = () => {
        imageInputRef.current?.click();
    };

    // -------------------------------------------------------------
    // 🔥 UPLOAD DA IMAGEM + UPDATE NO BANCO
    // -------------------------------------------------------------
    const handleUploadImage = async () => {
        if (!selectedFile) return alert("Nenhuma imagem selecionada.");

        startTransition(async () => {
            // 1 — Pega o usuário logado
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (!session?.user) {
                console.error("Usuário não logado");
                alert("Usuário não está autenticado.");
                return;
            }

            const user = session.user.id;

            // 2 — Faz o upload no Storage
            const { imageUrl: uploadedUrl, error } = await uploadImage({
                file: selectedFile,
                bucket: "fotos",
                userId: user, // 🔥 agora vai para uma pasta única por usuário
            });

            if (error || !uploadedUrl) {
                alert("Erro ao enviar imagem: " + error);
                return;
            }

            // 3 — Atualiza a tabela Usuários
            const { error: updateError } = await supabase
                .from("Usuários")
                .update({ Foto_Underline_Perfil: uploadedUrl })
                .eq("id", user);

            if (updateError) {
                console.error(updateError);
                alert("Erro ao salvar URL no banco: " + updateError.message);
                return;
            }

            // 4 — Atualiza a interface
            setImageUrl(uploadedUrl);
            setPreviewUrl(null);
            setSelectedFile(null);

            alert("Foto atualizada com sucesso!");
        });
    };

    const handleCancel = () => {
        setPreviewUrl(null);
        setSelectedFile(null);
        if (imageInputRef.current) imageInputRef.current.value = "";
    };

    return (
        <main className="flex-col items-center min-h-screen bg-white text-gray-800 font-sans w-full">
            <section className="flex flex-col items-center w-full max-w-xs md:max-w-md lg:max-w-lg py-20 mx-auto">
                {/* Foto */}
                <figure className="w-[35dvw] md:w-[15dvw] mb-4 rounded-full overflow-hidden border-4 border-[#66823a] shadow-md">
                    <Image
                        src={previewUrl || imageUrl}
                        alt="Foto de Perfil"
                        width={150}
                        height={150}
                        className="w-full h-full object-cover"
                    />
                </figure>

                {/* Input oculto */}
                <input
                    type="file"
                    hidden
                    accept="image/*"
                    ref={imageInputRef}
                    onChange={handleImageChange}
                />

                {!previewUrl ? (
                    <button
                        onClick={handleClickChangePhoto}
                        style={{ backgroundColor: GREEN_DARK }}
                        className="hover:bg-[#66823a] text-white font-bold text-[15px] py-2 px-10 rounded-xl shadow-md mb-12"
                    >
                        Mudar Foto
                    </button>
                ) : (
                    <div className="flex gap-3 mb-12">
                        <button
                            onClick={handleUploadImage}
                            style={{ backgroundColor: GREEN_DARK }}
                            className="hover:bg-[#66823a] text-white font-bold text-[15px] py-2 px-8 rounded-xl shadow-md"
                        >
                            Confirmar
                        </button>
                        <button
                            onClick={handleCancel}
                            className="bg-gray-400 hover:bg-gray-500 text-white font-bold text-[15px] py-2 px-8 rounded-xl shadow-md"
                        >
                            Cancelar
                        </button>
                    </div>
                )}

                {/* Formulário — deixei igual */}
                <form className="w-full flex flex-col gap-5" onSubmit={(e) => e.preventDefault()}>
                    <label
                        style={!isEditing ? { backgroundColor: GRAY_LIGHT, borderColor: GRAY_BORDER } : {}}
                        className={`flex items-center rounded-lg overflow-hidden h-12 shadow-sm border ${
                            isEditing ? "ring-1 ring-[#7fa048] bg-white border-[#7fa048]" : ""
                        }`}
                    >
                        <input
                            ref={inputRef}
                            type="text"
                            value={userName}
                            onChange={(e) => setUserName(e.target.value)}
                            readOnly={!isEditing}
                            className="flex-grow bg-transparent px-4 text-gray-700 text-base outline-none"
                        />
                        <button
                            type="button"
                            onClick={handleEditToggle}
                            style={{ backgroundColor: GREEN_DARK }}
                            className="w-12 h-full flex items-center justify-center cursor-pointer hover:bg-[#66823a]"
                        >
                            {isEditing ? (
                                <Check className="text-white" size={20} strokeWidth={3} />
                            ) : (
                                <Edit className="text-white" size={20} strokeWidth={2.5} />
                            )}
                        </button>
                    </label>

                    <label
                        style={{ backgroundColor: GRAY_LIGHT, borderColor: GRAY_BORDER }}
                        className="flex items-center rounded-lg overflow-hidden h-12 shadow-sm border"
                    >
                        <input
                            type="email"
                            defaultValue="nome.sobrenome@gmail.com"
                            className="flex-grow bg-transparent px-4 text-gray-700 text-base outline-none text-center font-medium"
                            readOnly
                        />
                    </label>

                    <button
                        type="button"
                        style={{ backgroundColor: GREEN_DARK }}
                        className="hover:bg-[#66823a] text-white font-bold text-lg py-3 rounded-xl shadow-lg mt-4 w-full"
                    >
                        Redefinir Senha
                    </button>
                </form>
            </section>

            <footer className="flex justify-center gap-5 w-full mt-auto pb-10">
                <button
                    style={{ borderColor: GREEN_DARK, color: GREEN_DARK }}
                    className="border bg-white px-7 py-1 rounded-full hover:bg-green-50 flex items-center gap-2"
                >
                    Sair <LogOut size={18} />
                </button>

                <button className="border border-red-500 text-red-500 bg-white px-5 py-1 rounded-full hover:bg-red-50 flex items-center gap-2">
                    Excluir <Trash2 size={18} />
                </button>
            </footer>
        </main>
    );
}
