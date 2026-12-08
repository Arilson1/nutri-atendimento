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
- A **Agenda** é compartilhada entre a nutricionista e a recepção dela.
- Para tornar alguém administrador: `update public.profiles set is_admin = true where email = '...';` no SQL do Supabase.

## Avisos

- As faixas de referência dos exames (`src/lib/defaults.ts`) são valores usuais para adultos e variam por laboratório: confira com o laudo.
- Os alimentos iniciais são valores aproximados da TACO: confira antes de usar com pacientes.
- A classificação do IMC é a da OMS para adultos.
