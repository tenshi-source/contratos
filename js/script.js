(function () {
  const form = document.getElementById("contratoForm");
  const btnDownload = document.getElementById("btnDownload");
  const bebidasContainer = document.getElementById("bebidasContainer");

  // Máscara de CPF: 000.000.000-00
  const cpfInput = document.getElementById("cpf");
  cpfInput.addEventListener("input", function (e) {
    let valor = e.target.value.replace(/\D/g, "");
    valor = valor.substring(0, 11);
    valor = valor.replace(/(\d{3})(\d)/, "$1.$2");
    valor = valor.replace(/(\d{3})(\d)/, "$1.$2");
    valor = valor.replace(/(\d{3})(\d{1,2})/, "$1-$2");
    e.target.value = valor;
  });

  function atualizarDetalhesServicos() {
    document.querySelectorAll('.detalhe-servico[data-for], .detalhe-checkbox[data-for]').forEach(function (detalhe) {
      const nome = detalhe.dataset.for;
      const checkbox = Array.from(document.querySelectorAll('input[name="servico_selecionado"], input[name="brinde_selecionado"]'))
        .find(function (item) {
          return item.value === nome;
        });
      const ativo = checkbox && checkbox.checked;
      detalhe.classList.toggle("is-visible", ativo);

      detalhe.querySelectorAll("input").forEach(function (input) {
        input.required = ativo && input.type !== "checkbox";
        if (!ativo) {
          if (input.type === "checkbox") {
            input.checked = false;
          } else {
            input.value = "";
          }
        }
      });
    });
  }

  document.querySelectorAll('input[name="servico_selecionado"], input[name="brinde_selecionado"]').forEach(function (checkbox) {
    checkbox.addEventListener("change", atualizarDetalhesServicos);
  });
  atualizarDetalhesServicos();

  const progressItems = document.querySelectorAll(".progress-item");
  const progressTargets = document.querySelectorAll(".card[id]");

  if ("IntersectionObserver" in window) {
    const progressObserver = new IntersectionObserver(function (entries) {
      const visible = entries
        .filter(function (entry) { return entry.isIntersecting; })
        .sort(function (a, b) { return b.intersectionRatio - a.intersectionRatio; })[0];

      if (!visible) {
        return;
      }

      progressItems.forEach(function (item) {
        item.classList.toggle("is-active", item.getAttribute("href") === "#" + visible.target.id);
      });
    }, {
      rootMargin: "-18% 0px -58% 0px",
      threshold: [0.1, 0.25, 0.5],
    });

    progressTargets.forEach(function (target) {
      progressObserver.observe(target);
    });
  }

  function adicionarBebida() {
    const item = document.createElement("div");
    item.className = "bebida-item";
    item.innerHTML =
      '<div class="bebida-campo"><label>Marca</label>' +
      '<input type="text" name="bebida_marca[]" placeholder="Marca do Chopp ou Vinho" maxlength="100" /></div>' +
      '<div class="bebida-campo"><label>Quantidade em litros</label>' +
      '<input type="number" name="bebida_litros[]" min="0.1" step="0.1" placeholder="Ex.: 20" /></div>' +
      '<button type="button" class="btn-remover-bebida" onclick="removerBebida(this)">Remover</button>';
    bebidasContainer.appendChild(item);
    atualizarDetalhesServicos();
  }

  window.adicionarBebida = adicionarBebida;

  window.removerBebida = function (btn) {
    const itens = bebidasContainer.querySelectorAll(".bebida-item");
    if (itens.length > 1) {
      btn.closest(".bebida-item").remove();
    } else {
      itens[0].querySelectorAll("input").forEach(function (input) {
        input.value = "";
      });
    }
  };

  function formatarCPF(cpf) {
    return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  }

  function formatarMoeda(valor) {
    const numero = Number(valor);
    if (!Number.isFinite(numero)) {
      return "R$ 0,00";
    }
    return numero.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  function formatarDataEvento(valor) {
    if (!valor) {
      return "";
    }
    const partes = valor.split("-");
    if (partes.length !== 3) {
      return valor;
    }
    return partes[2] + "/" + partes[1] + "/" + partes[0];
  }

  function textoPagamento(valor, valorTotal, dataEvento, quantidadeParcelas) {
    const total = formatarMoeda(valorTotal);
    const data = formatarDataEvento(dataEvento);
    const parcelas = Number(quantidadeParcelas);

    switch (valor) {
      case "avista":
        return "À vista - " + total;
      case "reserva":
        const reserva = Number(valorTotal) * 0.5;
        return "50% para reserva (" + formatarMoeda(reserva) +
          ") e o restante anteriormente ao evento em " + (data || "data a definir") +
          " (" + formatarMoeda(reserva) + ")";
      case "parcelado":
        if (!parcelas) {
          return "Parcelamento em até 12x sem juros - " + total;
        }
        return parcelas + "x sem juros de " +
          formatarMoeda(Number(valorTotal) / parcelas) + " - Total: " + total;
      default:
        return valor;
    }
  }

  const valorTotalInput = document.getElementById("valorTotal");
  const dataEventoInput = document.getElementById("dataEvento");
  const parcelasCampo = document.getElementById("parcelasCampo");
  const quantidadeParcelasInput = document.getElementById("quantidadeParcelas");
  const pagamentoCalculado = document.getElementById("pagamentoCalculado");

  function atualizarPagamento() {
    const formData = new FormData(form);
    const valorTotal = formData.get("valor_total") || "";
    const dataEvento = formData.get("data_evento") || "";
    const pagamento = formData.get("pagamento") || "";
    const quantidadeParcelas = formData.get("quantidade_parcelas") || "";

    const parcelado = pagamento === "parcelado";
    parcelasCampo.style.display = parcelado ? "flex" : "none";
    quantidadeParcelasInput.required = parcelado;
    if (!parcelado) {
      quantidadeParcelasInput.value = "";
    }

    pagamentoCalculado.textContent = pagamento
      ? textoPagamento(pagamento, valorTotal, dataEvento, quantidadeParcelas)
      : "";
  }

  valorTotalInput.addEventListener("input", atualizarPagamento);
  dataEventoInput.addEventListener("change", atualizarPagamento);
  quantidadeParcelasInput.addEventListener("change", atualizarPagamento);
  form.querySelectorAll('input[name="pagamento"]').forEach(function (radio) {
    radio.addEventListener("change", atualizarPagamento);
  });
  atualizarPagamento();

  btnDownload.addEventListener("click", function () {
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const textoOriginal = btnDownload.textContent;
    btnDownload.disabled = true;
    btnDownload.textContent = "Gerando contrato...";
    setTimeout(function () {
      btnDownload.disabled = false;
      btnDownload.textContent = textoOriginal;
    }, 1400);

    const formData = new FormData(form);
    const nome = formData.get("nome") || "";
    const cpfRaw = formData.get("cpf") || "";
    const cpf = cpfRaw.replace(/\D/g, "");
    const endereco = formData.get("endereco") || "";
    const pagamento = formData.get("pagamento") || "";
    const valorTotal = formData.get("valor_total") || "";
    const dataEvento = formData.get("data_evento") || "";
    const quantidadeParcelas = formData.get("quantidade_parcelas") || "";
    const servicos = formData.getAll("servico_selecionado").map(function (servico) {
      if (servico === "Cabine Fotográfica") {
        const tempo = formData.get("cabine_tempo");
        return "Cabine Fotográfica - Tempo: " + (tempo || "Não informado");
      }
      if (servico === "Robô de LED") {
        const bazuca = formData.get("robo_bazuca");
        return "Robô de LED" + (bazuca ? " - Com adicional de Bazuca" : "");
      }
      if (servico === "DJ") {
        const tempo = formData.get("dj_tempo");
        return "DJ - Tempo: " + (tempo || "Não informado");
      }
      if (servico === "Reserva de Chopp/Vinho") {
        const marcas = formData.getAll("bebida_marca[]");
        const litros = formData.getAll("bebida_litros[]");
        const reservas = marcas.map(function (marca, i) {
          if (!marca.trim() && !litros[i]) {
            return null;
          }
          return "Marca: " + (marca.trim() || "Não informada") +
            " - Quantidade: " + (litros[i] ? litros[i] + " litros" : "Não informada");
        }).filter(Boolean);
        return "Reserva de Chopp/Vinho" +
          (reservas.length ? " - " + reservas.join("; ") : " - Não informada");
      }
      return servico;
    });
    const brindes = formData.getAll("brinde_selecionado").map(function (brinde) {
      if (brinde === "Copos Personalizados") {
        const quantidade = formData.get("copos_quantidade");
        return "Copos Personalizados - Quantidade: " + (quantidade || "Não informada") +
          " - Cliente deverá enviar a arte";
      }
      return "Papelaria personalizada - Cliente deverá enviar a arte";
    });
    const obrigacoes = formData.get("obrigacoes") || "";

    const dataAtual = new Date().toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margem = 20;
    const larguraUtil = pageWidth - margem * 2;

    const dourado = [197, 160, 89];
    const douradoClaro = [238, 214, 159];
    const douradoEscuro = [116, 88, 45];
    const preto = [12, 12, 12];
    const cinza = [210, 207, 198];
    const painel = [24, 24, 22];

    function prepararPagina() {
      doc.setFillColor(...preto);
      doc.rect(0, 0, pageWidth, pageHeight, "F");

      doc.setFillColor(22, 20, 16);
      doc.rect(0, 0, pageWidth, 16, "F");
      doc.setFillColor(...douradoEscuro);
      doc.rect(0, 15.5, pageWidth, 0.8, "F");

      doc.setDrawColor(...douradoEscuro);
      doc.setLineWidth(0.5);
      doc.line(0, 42, pageWidth - 35, 0);
      doc.line(pageWidth - 24, pageHeight, 145, 170);

      doc.setDrawColor(...dourado);
      doc.setLineWidth(0.25);
      doc.line(margem, pageHeight - 14, pageWidth - margem, pageHeight - 14);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(...dourado);
      doc.text("I&S PERSONALIZADOS  |  CONTRATO DIGITAL", margem, pageHeight - 8);
    }

    function novaPagina() {
      doc.addPage();
      prepararPagina();
      return 24;
    }

    function garantirEspaco(y, altura) {
      if (y + altura <= pageHeight - 22) {
        return y;
      }
      return novaPagina();
    }

    function calcularLinhas(textos, fontSize, largura) {
      doc.setFontSize(fontSize);
      let total = 0;
      textos.forEach(function (texto) {
        const linhas = doc.splitTextToSize(texto, largura);
        total += linhas.length;
      });
      return total;
    }

    function adicionarSecao(titulo, linhasTexto, y, config) {
      const opcoes = config || {};
      const fontSize = opcoes.fontSize || 9.5;
      const lineHeight = opcoes.lineHeight || 5.3;
      const larguraInterna = larguraUtil - 18;

      doc.setFont("helvetica", "normal");
      const quantidadeLinhas = calcularLinhas(linhasTexto, fontSize, larguraInterna);
      const altura = 18 + quantidadeLinhas * lineHeight;
      y = garantirEspaco(y, altura);

      doc.setFillColor(...painel);
      doc.roundedRect(margem, y, larguraUtil, altura, 3, 3, "F");
      doc.setDrawColor(...douradoEscuro);
      doc.setLineWidth(0.35);
      doc.roundedRect(margem, y, larguraUtil, altura, 3, 3, "S");

      doc.setFillColor(...dourado);
      doc.rect(margem, y + 7, 2.2, 10, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(...douradoClaro);
      doc.text(titulo, margem + 8, y + 9);

      let textoY = y + 16;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(fontSize);
      doc.setTextColor(...cinza);

      linhasTexto.forEach(function (linha) {
        const partes = doc.splitTextToSize(linha, larguraInterna);
        partes.forEach(function (parte) {
          doc.text(parte, margem + 8, textoY, { align: "left" });
          textoY += lineHeight;
        });
      });

      return y + altura + 5;
    }

    function adicionarTitulo(logoImage) {
      prepararPagina();

      if (logoImage) {
        const logoLargura = 42;
        const proporcao = logoImage.height / logoImage.width;
        const logoAltura = Math.min(48, logoLargura * proporcao);
        doc.addImage(
          logoImage,
          "PNG",
          (pageWidth - logoLargura) / 2,
          20,
          logoLargura,
          logoAltura
        );
      }

      let y = 68;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(20);
      doc.setTextColor(...douradoClaro);
      doc.text("CONTRATO DE PRESTAÇÃO DE SERVIÇOS", pageWidth / 2, y, { align: "center" });

      doc.setDrawColor(...dourado);
      doc.setLineWidth(0.8);
      doc.line(margem + 18, y + 5, pageWidth - margem - 18, y + 5);

      y += 16;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...cinza);
      doc.text(
        "Contratante e Contratado firmam o presente contrato mediante as cláusulas descritas neste documento.",
        margem,
        y,
        { align: "center", maxWidth: larguraUtil }
      );

      y += 9;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(...douradoClaro);
      doc.text(
        "Contratada: I&S PERSONALIZADOS, CNPJ 38.191.188/0001-75.",
        pageWidth / 2,
        y,
        { align: "center" }
      );

      return y + 12;
    }

    function gerarContrato(logoImage) {
      let y = adicionarTitulo(logoImage);

      y = adicionarSecao("DADOS DO CONTRATANTE", [
        "Contratante: " + nome,
        "CPF: " + formatarCPF(cpf),
        "Endereço do local: " + endereco,
      ], y);

      y = adicionarSecao("DADOS DO EVENTO", [
        "Data do evento: " + (formatarDataEvento(dataEvento) || "Não informada"),
        textoPagamento(pagamento, valorTotal, dataEvento, quantidadeParcelas),
      ], y);

      const linhasServicos = servicos.length
        ? servicos.map(function (servico, i) { return (i + 1) + ". " + servico; })
        : ["Não informado."];
      y = adicionarSecao("SERVIÇOS CONTRATADOS", linhasServicos, y);

      const linhasBrindes = brindes.length
        ? brindes.map(function (brinde, i) { return (i + 1) + ". " + brinde; })
        : ["Não informado."];
      y = adicionarSecao("BRINDES", linhasBrindes, y);

      y = adicionarSecao("DAS OBRIGAÇÕES", obrigacoes.split(/\r?\n/).filter(function (linha) {
        return linha.trim();
      }), y, { fontSize: 8.5, lineHeight: 4.7 });

      y = garantirEspaco(y, 48);
      doc.setDrawColor(...douradoEscuro);
      doc.setLineWidth(0.35);
      doc.line(margem, y, pageWidth - margem, y);
      y += 12;

      doc.setFont("helvetica", "italic");
      doc.setFontSize(8);
      doc.setTextColor(...douradoClaro);
      doc.text("Emitido em " + dataAtual, margem, y);
      doc.text("I&S Personalizados", pageWidth - margem, y, { align: "right" });
      y += 16;

      doc.setDrawColor(...cinza);
      doc.setLineWidth(0.45);
      doc.line(margem, y, margem + 62, y);
      doc.line(pageWidth - margem - 62, y, pageWidth - margem, y);
      y += 6;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(...cinza);
      doc.text("CONTRATANTE", margem, y);
      doc.text("CONTRATADO", pageWidth - margem, y, { align: "right" });

      const nomeArquivo = (nome || "contrato")
        .toLowerCase()
        .replace(/\s+/g, "_")
        .replace(/[^a-z0-9_]/g, "") +
        "_contrato.pdf";

      doc.save(nomeArquivo);
    }

    const logoImg = new Image();
    logoImg.src = "assets/logo.png?v=20261212logo";
    let contratoGerado = false;

    function executarGeracao(logoImage) {
      if (contratoGerado) {
        return;
      }
      contratoGerado = true;
      gerarContrato(logoImage);
    }

    logoImg.onload = function () {
      executarGeracao(logoImg);
    };
    logoImg.onerror = function () {
      executarGeracao(null);
    };
    setTimeout(function () {
      executarGeracao(null);
    }, 800);
  });
})();
