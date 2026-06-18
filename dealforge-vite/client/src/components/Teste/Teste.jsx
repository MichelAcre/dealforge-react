import React, { useEffect } from 'react';
import { supabase } from "../../services/supabase";

const Teste = () => {
  console.log("COMPONENTE RENDERIZOU");

  useEffect(() => {
    console.log("USE EFFECT EXECUTOU");

    async function testar() {
      console.log("ENTROU NA FUNÇÃO");

      const { data, error } = await supabase
        .from('games')
        .select('*');

      console.log('Dados:', data);
      console.log('Erro:', error);
    }

    testar();
  }, []);

  return (
    <div>
      <h1>oi</h1>
    </div>
  );
};

export default Teste;