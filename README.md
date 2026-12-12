# Contrato de Prestação de Serviços

Site estático para GitHub Pages que gera um contrato de prestação de serviços em PDF com estética preta e dourada.

## Estrutura

```
index.html          # Página principal com o formulário
css/style.css       # Estética preta e dourada
js/script.js        # Geração do PDF com jsPDF
assets/logo.png     # Logo da empresa (I&S Personalizados)
```

## Funcionalidades

- Preenchimento de: Nome do Contratante, CPF (com máscara automática) e Endereço do Local
- Três opções de pagamento:
  - À vista
  - 50% para reserva e o restante anteriormente ao evento
  - Parcelamento em até 12x sem juros
- Seleção estruturada de serviços, brindes e seus detalhes opcionais
- Reservas de Chopp/Vinho podem ser adicionadas várias vezes, com marca e litros diferentes
- Data do evento, valor total e cálculos automáticos para à vista, 50/50 e parcelamento em até 12x
- Estética preta e dourada com gradientes, cartões refinados e logo responsiva
- Interface editorial responsiva com grade horizontal no computador e fluxo vertical no celular
- PDF preto e dourado com capa elegante, cartões informativos, marca e assinaturas
- Texto editável de "Das obrigações" já preenchido com as cláusulas padrão
- Download do contrato preenchido em PDF, com logo anexada e layout preto/dourado

## Publicar no GitHub Pages

1. Crie um repositório no GitHub (ex.: `contratos`)
2. Envie os arquivos deste projeto para o repositório
3. Vá em **Settings > Pages**
4. Em **Build and deployment > Source**, selecione **Deploy from a branch**
5. Escolha a branch `main` (ou `master`) e a pasta `/ (root)`
6. Clique em **Save**

O site ficará disponível em `https://<seu-usuario>.github.io/<repositorio>/`

## Tecnologias

- HTML5, CSS3 e JavaScript puro
- [jsPDF](https://github.com/MrRio/jsPDF) (via CDN) para geração de PDF no navegador
