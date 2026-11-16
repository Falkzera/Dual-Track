# 01. Matriz CSD & Roteiro Anti-Viés (1º Diamante)

## Certezas (Com Evidência)
- **[C-01]** Agentes em CLI (`gemini`, `claude`, `codex`) geram código mais rápido do que um humano consegue auditar apenas lendo logs no terminal.
- **[C-02]** Dois agentes editando o mesmo diretório simultaneamente corrompem a árvore de trabalho se não houver isolamento via `git worktree`.
- **[C-03]** Sem restrições negativas explícitas (*"Não Faz"*), LLMs sofrem de alucinação de escopo (inventam tabelas e fluxos não solicitados).

## Suposições (Hipóteses Validadas)
- **[S-01]** Um ambiente híbrido estilo **Obsidian + Terminal Ghostty + Kanban Dinâmico** reduz o tempo de inspeção de arquitetura e diffs em mais de 60%.
- **[S-02]** Visualizar cursores de agentes arrastando cards e clicando para expandir em níveis (*Onda -> Feature -> História -> Tasks -> Pastas*) devolve o controle cognitivo ao engenheiro.

## Dúvidas Investigadas
- **[D-01]** Qual o limite ideal de WIP por coluna para evitar sobrecarga de revisão humana? (Definido em máx. 2 cards ativos por coluna de execução).
