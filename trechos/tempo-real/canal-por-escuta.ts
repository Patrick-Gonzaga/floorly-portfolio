// Trecho de dadosSupabase.ts (painel): escuta em tempo real das mudanças de um restaurante.
// `sb` é o cliente do Supabase e `novoId()` gera um identificador aleatório.

ouvir(rid, aoMudar) {
  const filtro = `restaurante_id=eq.${rid}`;
  // Nome único por escuta: várias partes da tela ouvem ao mesmo tempo (pedidos, aviso de cliente na mesa...).
  // Com o mesmo nome, o Supabase devolve o canal já ativo e acrescentar escutas nele derruba a tela.
  const canal = sb
    .channel(`restaurante-${rid}-${novoId()}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "pedidos", filter: filtro }, aoMudar)
    .on("postgres_changes", { event: "*", schema: "public", table: "chamados", filter: filtro }, aoMudar)
    .on("postgres_changes", { event: "*", schema: "public", table: "checkins", filter: filtro }, aoMudar)
    .on("postgres_changes", { event: "*", schema: "public", table: "reservas", filter: filtro }, aoMudar)
    .on("postgres_changes", { event: "*", schema: "public", table: "fila_espera", filter: filtro }, aoMudar)
    .on("postgres_changes", { event: "*", schema: "public", table: "entregas", filter: filtro }, aoMudar)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "posicoes_entrega", filter: filtro }, aoMudar)
    .subscribe();
  return () => void sb.removeChannel(canal);
},
