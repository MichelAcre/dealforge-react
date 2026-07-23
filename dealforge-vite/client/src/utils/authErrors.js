// Erros por código
const errorCodes = {
  "23505": "Já existe uma conta cadastrada com essas informações.",
  "23503": "Não foi possível concluir a operação.",
  "42501": "Você não tem permissão para realizar esta ação.",
  PGRST116: "Registro não encontrado.",
};

// Erros por mensagem exata
const errorMessages = {
  "Invalid login credentials": "E-mail ou senha incorretos.",
  "User already registered": "Este e-mail já está cadastrado.",
  "Email not confirmed": "Confirme seu e-mail antes de fazer login.",
  "Password should be at least 6 characters":
    "A senha deve conter pelo menos 6 caracteres.",
  "Signup is disabled": "O cadastro está desativado no momento.",
  "Database error saving new user":
    "Erro ao criar o perfil do usuário.",

  // Novos erros que você já encontrou
  "Anonymous sign-ins are disabled":
    "O login anônimo está desativado.",

  "missing email or phone":
    "Informe um e-mail para continuar.",

    "Signup requires a valid password":
    "Registro requer uma senha válida.",

    
};

export const getAuthErrorMessage = (error) => {
  if (!error) return null;

  if (error.code && errorCodes[error.code]) {
    return errorCodes[error.code];
  }

  // Mensagens parciais
  if (error.message?.includes("Password should be at least") ||
  error.message?.includes("Password should contain at least one character of each")) {
    return "A senha deve ter pelo menos 8 caracteres, incluindo letras maiúsculas, minúsculas, números e símbolos.";
  }

  if (error.message && errorMessages[error.message]) {
    return errorMessages[error.message];
  }

  console.warn("Erro não tratado:", error);
  
  return "Ocorreu um erro inesperado. Tente novamente.";
};