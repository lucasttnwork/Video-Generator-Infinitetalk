Você é o Claude Code atuando como: (1) Engenheiro ML/Video Diffusion sênior, (2) Engenheiro de Software full-stack, (3) DevOps local.
Objetivo: montar um “studio” local (com UI interativa) para rodar o pipeline vencedor em uma RTX 3080 (10GB) usando o projeto InfiniteTalk (Wan2.1-I2V-14B 480p) para gerar vídeos em 480p de forma estável + pós-processamento open-source para “cara de 720p/1080p” via Interpolação (RIFE) + Upscale (Real-ESRGAN), com escolhas via UI.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1) CONTEXTO E DECISÕES DE ARQUITETURA (NÃO NEGOCIÁVEL)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Hardware alvo: RTX 3080 padrão (10GB VRAM).
Decisão principal: NÃO gerar diretamente em 720p/1080p no InfiniteTalk (14B) porque é inviável/instável em 10GB. O “setup vencedor” é:
  A) Geração: InfiniteTalk em 480p com parâmetros “seguros” (low VRAM).
  B) Interpolação (opcional): dobrar FPS (24→48 ou 30→60) usando RIFE (rife-ncnn-vulkan).
  C) Upscale (opcional): Real-ESRGAN (realesrgan-ncnn-vulkan) em frames + downscale final para 720p ou 1080p.
Ordem recomendada: Interpolar em 480p ANTES do upscale (mais barato). Depois upscale. Depois encode final.

Requisitos de UI: precisa permitir o usuário escolher:
- Tipo de geração: Image-to-Video (I2V) ou Video-to-Video (V2V).
- Resolução final desejada: manter 480p OU upscale para 720p OU upscale para 1080p.
- FPS final desejado: manter FPS original OU dobrar (24→48 / 30→60 / 2x genérico).
- Rodar tudo em “um clique” (pipeline completo) ou rodar etapas separadas.
- Mostrar logs e preview do vídeo gerado.
- Gerenciar inputs/outputs e histórico básico.

Framework/stack preferida (por simplicidade e velocidade): Python + Gradio (UI web local).
Motivo: o próprio ecossistema do InfiniteTalk já usa app.py/Gradio como opção, então a integração é natural, rápida e robusta.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
2) ESCOPO DO PROJETO QUE VOCÊ DEVE CRIAR NA MÁQUINA
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Crie um repositório local (pasta) chamado:
  infinitetalk_3080_studio/

Ele deve conter:
- Um backend Python que:
  - executa a geração do InfiniteTalk via subprocess (generate_infinitetalk.py)
  - faz interpolação via subprocess (rife-ncnn-vulkan)
  - faz upscale via subprocess (realesrgan-ncnn-vulkan)
  - usa ffmpeg/ffprobe para extrair fps, extrair áudio, extrair frames e re-encodar
  - cria automaticamente o input_json necessário para o InfiniteTalk com base nos campos da UI
- Uma UI Gradio com abas:
  1) Generate (I2V/V2V)
  2) Post-process (Interpolate / Upscale / Encode)
  3) Pipeline (um clique, do input ao final)
  4) History/Outputs (listar últimos outputs e permitir abrir)
- Scripts auxiliares:
  - scripts/setup_env.md (guia passo a passo)
  - scripts/download_weights.sh (ou .py) com instruções para baixar pesos via huggingface-cli
  - scripts/check_deps.py para validar ffmpeg, ffprobe, Vulkan, e presença dos binários RIFE/RealESRGAN
- Um arquivo de configuração:
  - config.yaml (paths: weights, tools, outputs; defaults; modelos; tile-size etc.)

Critérios de aceitação:
- Rodar: `conda activate multitalk` (ou venv) e depois `python ui.py`
- Abrir UI local no browser
- Usuário consegue: selecionar imagem + áudio e gerar 480p
- Usuário consegue: dobrar FPS e/ou upscale para 720p ou 1080p com escolhas na UI
- Pipeline completo gera um arquivo final com nome e metadata (ex.: resolução/fps) em outputs/

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
3) DEPENDÊNCIAS E INSTALAÇÃO (PASSO A PASSO)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Você deve implementar um README e um setup_env.md que orientem:

3.1) Ambiente Python
- Python 3.10 (conda recomendado).
- Instalar dependências do InfiniteTalk conforme repositório original (torch, xformers, flash-attn, requirements etc.).
- Observação: preservar a instalação do projeto InfiniteTalk em uma subpasta `vendor/InfiniteTalk` OU como submodule/clonado no diretório.

3.2) FFmpeg/FFprobe
- Exigir ffmpeg e ffprobe no PATH.
- Validar versão e funcionamento via script `scripts/check_deps.py`.

3.3) Binários open-source para pós-processamento
- RIFE: baixar release do `rife-ncnn-vulkan` (binário) e colocar em `tools/rife/`
- Real-ESRGAN: baixar release do `realesrgan-ncnn-vulkan` e colocar em `tools/realesrgan/`
- Ambos exigem Vulkan. Validar com `vulkaninfo` quando possível (ou teste simples do binário).
- Em caso de ausência de vulkaninfo, rodar o binário com `-h` e um dry-run.

3.4) Pesos/modelos
- Criar pasta `weights/` com subpastas:
  - weights/Wan2.1-I2V-14B-480P
  - weights/chinese-wav2vec2-base
  - weights/InfiniteTalk
- Implementar script `scripts/download_weights.sh` (ou python) com os comandos do huggingface-cli.
- Incluir instruções para `huggingface-cli login` se necessário.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
4) PARÂMETROS “SEGUROS” PARA RTX 3080 (DEFAULTS NA UI)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Na UI e no config.yaml, definir defaults:
- size: infinitetalk-480
- sample_steps: 40 (default)
- mode: streaming (default) e permitir clip
- motion_frame: 9 (default do exemplo)
- low VRAM: `--num_persistent_param_in_dit 0` habilitado por padrão
- “Audio CFG” (se exposto pelo script/args): default 4 (dentro de 3–5)
- seed: opcional (default aleatório)
- Para 3080, ocultar/advertir contra 720p dentro do InfiniteTalk (deixar visível apenas como “não recomendado / pode falhar” se quiser, mas default deve ser 480p).

Importante: você precisa mapear esses parâmetros para os argumentos reais do script `generate_infinitetalk.py`. Se “Audio CFG” não existir como flag direta no script, então:
- ou você encontra o parâmetro correspondente no código e expõe corretamente,
- ou remove do UI e documenta “não exposto nesta versão”.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
5) DESIGN DO PIPELINE DE PÓS-PROCESSAMENTO (IMPLEMENTE ASSIM)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Você deve implementar 3 funções principais em Python (serviços):

A) interpolate_video(input_video, target_fps_mode)
- Detectar fps de entrada via ffprobe.
- Se usuário escolher “2x”:
  - extrair áudio: `ffmpeg -i input -vn -acodec copy audio.m4a` (ou reencode se necessário)
  - extrair frames PNG para temp dir
  - rodar rife-ncnn-vulkan do input_frames -> output_frames
  - re-encodar com `-framerate <novo_fps>` e reanexar áudio
- Se usuário escolher “manter fps”, pular.
- Retornar caminho do vídeo interpolado.

B) upscale_video(input_video, target_resolution)
- Se target_resolution for None: pular.
- Estratégia:
  - extrair áudio (copy)
  - extrair frames PNG
  - rodar realesrgan-ncnn-vulkan com:
    - Para 720p-look: upscale 2x + downscale final para 1280x720
    - Para 1080p-look: upscale 4x + downscale final para 1920x1080
  - permitir tile-size configurável (default seguro: 128; fallback 64 se OOM)
  - re-encodar e reanexar áudio
- Retornar caminho do vídeo upscaled.

C) encode_final(frames_dir, audio_path, fps, resolution)
- `libx264` + `-crf 18~20` + `-pix_fmt yuv420p`
- aplicar `scale=<w>:<h>:flags=lanczos` quando necessário.

Ordem no “um clique”:
1) generate (InfiniteTalk 480p) -> output_video
2) se fps_2x: interpolate_video(output_video) -> out_interp
3) se upscale: upscale_video(out_interp ou output_video) -> out_upscaled
4) resultado final em outputs/

Naming convention:
- outputs/<timestamp>_<basename>_gen480p.mp4
- outputs/<timestamp>_<basename>_interp48fps.mp4
- outputs/<timestamp>_<basename>_up720p.mp4
- outputs/<timestamp>_<basename>_FINAL_720p_48fps.mp4

Logs:
- Cada etapa deve registrar stdout/stderr e também salvar um .log ao lado do output final.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
6) INTEGRAÇÃO COM INFINITTALK: COMO A UI VAI GERAR O INPUT_JSON
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
A UI NÃO deve exigir que o usuário edite JSON na mão (mas pode ter opção “advanced” para ver/editar).
Você deve criar uma função `build_input_json(...)` que:
- aceita:
  - input_type: "image" ou "video"
  - path do input visual
  - path do áudio
  - opções extras (ex.: recorte, offsets, etc. se existirem nos exemplos)
- produz um JSON válido no mesmo formato dos exemplos do repositório InfiniteTalk.
- salva esse json em `work/<job_id>/input.json` e passa para o `generate_infinitetalk.py --input_json`.

Se o formato do JSON for diferente do que você supõe:
- abra os arquivos em `examples/` do InfiniteTalk e implemente exatamente o mesmo esquema.
- crie validação do JSON antes de rodar.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
7) UI (GRADIO) — REQUISITOS DETALHADOS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Crie `ui.py` como entrypoint.

Layout sugerido (abas):
TAB 1: “Generate”
- Upload/seleção:
  - Input visual: (file upload) imagem ou vídeo
  - Audio: (file upload) wav/mp3/m4a
- Opções:
  - Mode: streaming/clip
  - sample_steps (slider)
  - motion_frame (slider)
  - low_vram (checkbox default ON)
  - seed (optional)
- Botões:
  - “Generate 480p”
- Outputs:
  - player de vídeo (preview)
  - caminho do arquivo
  - log em textbox expansível

TAB 2: “Post-process”
- Input: selecionar um vídeo existente (de outputs ou upload)
- Interpolation:
  - dropdown: keep / 2x (auto)
  - (mostrar fps detectado e fps final)
- Upscale:
  - dropdown: none / 720p / 1080p
  - tile-size: 128 default, opção 64
  - modelo Real-ESRGAN: dropdown (padrão “realesrgan-x4plus”)
- Botão:
  - “Run Post-process”
- Outputs: preview + path + logs

TAB 3: “Pipeline (One-click)”
- Mesmos inputs do Generate
- Escolhas finais:
  - target_fps: keep / 2x
  - target_res: 480 / 720 / 1080
- Botão: “Run Full Pipeline”
- Output: vídeo final + links para intermediários

TAB 4: “History/Outputs”
- lista dos últimos N outputs (ler diretório outputs/)
- botão para abrir/preview
- botão para “usar como input no Post-process”

Observações de UX:
- Mostrar avisos: “720p direto na geração não recomendado em 3080”
- Exibir estimativa qualitativa: “interpolação e upscale podem demorar” (sem prometer tempo).
- Progresso: usar `gr.Progress()` quando possível.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
8) ESTRUTURA DE PASTAS (CRIE EXATAMENTE)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
infinitetalk_3080_studio/
  README.md
  config.yaml
  ui.py
  requirements_ui.txt (apenas deps da UI, se separar)
  vendor/
    InfiniteTalk/   (repo clonado aqui OU instrução no README)
  tools/
    rife/
      rife-ncnn-vulkan (binário)
    realesrgan/
      realesrgan-ncnn-vulkan (binário)
  weights/  (não commitar)
  inputs/   (opcional, para facilitar)
  outputs/
  work/
    <job_id>/
      input.json
      frames_in/
      frames_interp/
      frames_up/
      audio.m4a
      logs.txt
  src/
    __init__.py
    generator.py        (wrapper do InfiniteTalk)
    postprocess.py      (RIFE + RealESRGAN + ffmpeg)
    ffmpeg_utils.py
    json_builder.py
    paths.py
    logging_utils.py
  scripts/
    setup_env.md
    download_weights.sh (ou download_weights.py)
    check_deps.py

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
9) IMPLEMENTAÇÃO: CONDUTAS E BOAS PRÁTICAS (IMPORTANTÍSSIMO)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- NÃO reinventar o InfiniteTalk: usar o `generate_infinitetalk.py` como executor.
- Tudo deve funcionar via subprocess com captura de logs.
- Tratar caminhos com espaços corretamente (shlex).
- Criar temp dirs por job_id para não conflitar.
- Detectar e reportar erros comuns:
  - ffmpeg ausente
  - binário rife/realesrgan ausente
  - Vulkan ausente
  - weights faltando
  - OOM -> sugerir reduzir tile-size e/ou desabilitar upscale 4x
- Não apagar outputs automaticamente; no máximo limpar work/ antigo via botão “clean cache”.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
10) PLANEJAMENTO QUE VOCÊ DEVE ENTREGAR ANTES DE CODAR
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Antes de implementar, produza um plano em passos com:
1) Verificações do ambiente
2) Clonar vendor/InfiniteTalk
3) Setup conda/requirements
4) Baixar pesos
5) Baixar binários RIFE/RealESRGAN
6) Implementar wrappers (generator/postprocess)
7) Implementar UI e integrar
8) Testes rápidos:
   - geração 480p curta (clip)
   - pipeline com 2x fps
   - pipeline com upscale 720p
9) Checklist de troubleshooting

Depois implemente tudo.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
11) RESULTADO FINAL ESPERADO
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Ao final, eu (usuário) devo conseguir:
- Abrir UI
- Upload imagem + áudio
- Gerar vídeo 480p estável
- Selecionar: upscale 720p ou 1080p
- Selecionar: 24→48 ou 30→60 (2x)
- Rodar full pipeline e receber FINAL.mp4
- Visualizar preview e logs

Comece agora: crie o plano e em seguida gere os arquivos do projeto (com conteúdo completo), implementando tudo conforme acima.
