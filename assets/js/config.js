// Decatec — ligação com o banco (Supabase). Veja "Área administrativa" no README.
// A chave aqui é a "anon public" do Supabase: ela é pública por natureza. Quem protege os dados
// são as regras do banco (supabase/esquema.sql): só administradores mudam peças e vídeos.
// Com os dois campos vazios, a área administrativa abre em modo demonstração (salva só neste navegador).
export default {
  supabaseUrl: '',
  supabaseChave: '',
};
