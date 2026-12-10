# Nutri Atendimento

Sistema de atendimento nutricional para várias nutricionistas: pacientes, anamnese, avaliação antropométrica (IMC, TMB, meta de calorias), exames laboratoriais, recordatório de 24 horas e plano alimentar com tabela de alimentos.

## Como rodar

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm test         # testes dos cálculos
npm run build    # gera a pasta dist/ para publicar
```

## Dados

Os dados ficam no Supabase (projeto `nutri-atendimento`). Cada tabela tem regras de acesso por usuário (RLS): cada conta só enxerga os próprios pacientes. O esquema está em `supabase/migrations/`.

A URL e a chave pública do Supabase estão em `src/lib/supabase.ts` e podem ser trocadas pelas variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_KEY`.

## Contas

- Quem cria conta pelo site fica com o cadastro **em análise** até um administrador aprovar em **Administração**. Sem aprovação, o banco não deixa ler nem gravar nada.
- Cada nutricionista só vê os próprios pacientes. O administrador vê apenas a lista de cadastros.
- Em **Meu perfil** cada uma define nome, CRN, contato, logo e cor: é o que sai no plano impresso e no link dos questionários.
- Em **Equipe** a nutricionista cadastra a recepção (nome, e-mail e senha provisória). A recepção vê só a **Agenda** e os **Pacientes** (nome e contato), e envia os links dos questionários. Ela não tem acesso a anamnese, avaliações, exames, planos nem às respostas: no banco, isso passa só por funções `recepcao_*` que devolvem esses campos.
- Na ficha do paciente, a aba **Evolução** junta o que foi lançado nas outras abas: resumo antes/agora, gráficos das medidas e dos exames (com a faixa de referência), tabela dos exames por data e o histórico completo do paciente. O botão de imprimir gera um relatório com a marca da nutri.
- A **Agenda** é a tela inicial e é compartilhada entre a nutricionista e a recepção dela.
- Em **Cartão** a nutricionista monta o cartão de visita virtual. Ele fica em `#/c/<endereço>`, aberto sem login (só os cartões publicados, pela função `cartao_publico`). Esse link pode ser gravado numa tag NFC: direto pelo sistema no Chrome do Android (Web NFC), ou pelo app NFC Tools em outros aparelhos. A tela também gera um QR code, e a página pública tem o botão "Salvar contato" (.vcf).
- Para tornar alguém administrador: `update public.profiles set is_admin = true where email = '...';` no SQL do Supabase.

## Avisos

- As faixas de referência dos exames (`src/lib/defaults.ts`) são valores usuais para adultos e variam por laboratório: confira com o laudo.
- Os alimentos iniciais são valores aproximados da TACO: confira antes de usar com pacientes.
- A classificação do IMC é a da OMS para adultos.
