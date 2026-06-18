export const getAuthErrorMessage = (error) => {
  if (!error) return null;

  // Erros por código
  switch (error.code) {
    case "23505":
      return "Já existe uma conta cadastrada com essas informações.";

    case "23503":
      return "Não foi possível concluir a operação.";

    case "42501":
      return "Você não tem permissão para realizar esta ação.";

    case "PGRST116":
      return "Registro não encontrado.";
  }

  // Erros por mensagem
  switch (error.message) {
    case "Invalid login credentials":
      return "E-mail ou senha incorretos.";

    case "User already registered":
      return "Este e-mail já está cadastrado.";

    case "Email not confirmed":
      return "Confirme seu e-mail antes de fazer login.";

    case "Password should be at least 6 characters":
      return "A senha deve conter pelo menos 6 caracteres.";

    case "Signup is disabled":
      return "O cadastro está desativado no momento.";

    case "Database error saving new user":
      return "Erro ao criar o perfil do usuário.";

    default:
      return error.message || "Ocorreu um erro inesperado.";
  }
};