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

  function textoPagamento(valor) {
    switch (valor) {
      case "avista":
        return "À vista";
      case "reserva":
        return "50% para reserva e o restante anteriormente ao evento";
      case "parcelado":
        return "Parcelamento em até 12x sem juros";
      default:
        return valor;
    }
  }

  btnDownload.addEventListener("click", function () {
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const formData = new FormData(form);
    const nome = formData.get("nome") || "";
    const cpfRaw = formData.get("cpf") || "";
    const cpf = cpfRaw.replace(/\D/g, "");
    const endereco = formData.get("endereco") || "";
    const pagamento = formData.get("pagamento") || "";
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

    // Cores da empresa (preto e dourado)
    const dourado = [197, 160, 89];
    const douradoEscuro = [143, 115, 68];
    const preto = [10, 10, 10];

    function adicionarListaPDF(doc, titulo, itens, y) {
      if (y > pageHeight - 35) {
        doc.addPage();
        y = margem;
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(...dourado);
      doc.text(titulo, margem, y);
      y += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(...preto);

      if (itens.length === 0) {
        doc.text("Não informado.", margem, y);
        return y + 8;
      }

      itens.forEach(function (item, i) {
        const partes = doc.splitTextToSize((i + 1) + ". " + item, larguraUtil);
        partes.forEach(function (parte) {
          if (y > pageHeight - margem - 10) {
            doc.addPage();
            y = margem;
          }
          doc.text(parte, margem, y, { align: "justify", maxWidth: larguraUtil });
          y += 7;
        });
      });

      return y + 4;
    }

    function adicionarObrigacoes(doc, y) {
      if (y > pageHeight - 35) {
        doc.addPage();
        y = margem;
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(...dourado);
      doc.text("DAS OBRIGAÇÕES", margem, y);
      y += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...preto);

      const linhas = obrigacoes.split(/\r?\n/);
      linhas.forEach(function (linha) {
        const texto = linha.trim();
        if (texto === "") {
          y += 3;
          return;
        }

        const partes = doc.splitTextToSize(texto, larguraUtil);
        partes.forEach(function (parte) {
          if (y > pageHeight - margem - 10) {
            doc.addPage();
            y = margem;
          }
          doc.text(parte, margem, y, { align: "justify", maxWidth: larguraUtil });
          y += 5;
        });
      });

      if (y > pageHeight - 55) {
        doc.addPage();
        y = margem;
      }

      return y + 8;
    }

    // --- Logo no topo do PDF ---
    const logoImg = new Image();
    logoImg.src = "assets/logo.png";

    logoImg.onload = function () {
      const logoLargura = 50;
      const logoAltura = (logoImg.height * logoLargura) / logoImg.width;
      doc.addImage(
        logoImg,
        "PNG",
        (pageWidth - logoLargura) / 2,
        margem,
        logoLargura,
        logoAltura
      );

      let y = margem + logoAltura + 12;

      // Linha decorativa dourada
      doc.setDrawColor(...dourado);
      doc.setLineWidth(0.8);
      doc.line(margem, y, pageWidth - margem, y);
      y += 10;

      // Título
      doc.setFont("helvetica", "bold");
      doc.setFontSize(20);
      doc.setTextColor(...dourado);
      doc.text("CONTRATO DE PRESTAÇÃO DE SERVIÇOS", pageWidth / 2, y, {
        align: "center",
      });
      y += 10;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(...preto);
      doc.text(
        "Contratante e Contratado, neste ato contratantes, têm entre si justo e contratado o presente contrato, que se regerá pelas cláusulas seguintes:",
        margem,
        y,
        { align: "justify", maxWidth: larguraUtil }
      );
      y += 14;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text(
        "Contratada: I&S PERSONALIZADOS, inscrita no CNPJ 38.191.188/0001-75.",
        margem,
        y,
        { align: "justify", maxWidth: larguraUtil }
      );
      y += 12;

      // Dados do Contratante
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(...dourado);
      doc.text("DADOS DO CONTRATANTE", margem, y);
      y += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(...preto);
      doc.text("Nome: " + nome, margem, y);
      y += 7;
      doc.text("CPF: " + formatarCPF(cpf), margem, y);
      y += 7;
      doc.text("Endereço: " + endereco, margem, y);
      y += 12;

      // Forma de Pagamento
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(...dourado);
      doc.text("FORMA DE PAGAMENTO", margem, y);
      y += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(...preto);
      doc.text(textoPagamento(pagamento), margem, y, {
        align: "justify",
        maxWidth: larguraUtil,
      });
      y += 12;

      // Lista de Serviços
      y = adicionarListaPDF(doc, "SERVIÇOS CONTRATADOS", servicos, y);
      y = adicionarListaPDF(doc, "BRINDES", brindes, y + 4);
      y = adicionarObrigacoes(doc, y + 6);

      // Rodapé com data e assinatura
      doc.setDrawColor(...dourado);
      doc.setLineWidth(0.5);
      doc.line(margem, y, pageWidth - margem, y);
      y += 10;

      doc.setFont("helvetica", "italic");
      doc.setFontSize(9);
      doc.setTextColor(...douradoEscuro);
      doc.text("Emitido em " + dataAtual, margem, y);
      doc.text(
        "I&S Personalizados",
        pageWidth - margem,
        y,
        { align: "right" }
      );
      y += 12;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(...preto);
      doc.text("_______________________________", margem, y);
      doc.text("_______________________________", pageWidth / 2 + 10, y);
      y += 7;
      doc.text("Contratante", margem, y);
      doc.text("Contratado", pageWidth / 2 + 10, y);

      // Nome do arquivo com nome do contratante
      const nomeArquivo = (nome || "contrato")
        .toLowerCase()
        .replace(/\s+/g, "_")
        .replace(/[^a-z0-9_]/g, "") +
        "_contrato.pdf";

      doc.save(nomeArquivo);
    };

    logoImg.onerror = function () {
      // Se a logo não carregar, gera o PDF sem a imagem
      let y = margem;

      doc.setDrawColor(...dourado);
      doc.setLineWidth(0.8);
      doc.line(margem, y, pageWidth - margem, y);
      y += 12;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(20);
      doc.setTextColor(...dourado);
      doc.text("CONTRATO DE PRESTAÇÃO DE SERVIÇOS", pageWidth / 2, y, {
        align: "center",
      });
      y += 14;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(...preto);
      doc.text(
        "Contratante e Contratado, neste ato contratantes, têm entre si justo e contratado o presente contrato, que se regerá pelas cláusulas seguintes:",
        margem,
        y,
        { align: "justify", maxWidth: larguraUtil }
      );
      y += 16;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text(
        "Contratada: I&S PERSONALIZADOS, inscrita no CNPJ 38.191.188/0001-75.",
        margem,
        y,
        { align: "justify", maxWidth: larguraUtil }
      );
      y += 12;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(...dourado);
      doc.text("DADOS DO CONTRATANTE", margem, y);
      y += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(...preto);
      doc.text("Nome: " + nome, margem, y);
      y += 7;
      doc.text("CPF: " + formatarCPF(cpf), margem, y);
      y += 7;
      doc.text("Endereço: " + endereco, margem, y);
      y += 12;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(...dourado);
      doc.text("FORMA DE PAGAMENTO", margem, y);
      y += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(...preto);
      doc.text(textoPagamento(pagamento), margem, y, {
        align: "justify",
        maxWidth: larguraUtil,
      });
      y += 12;

      y = adicionarListaPDF(doc, "SERVIÇOS CONTRATADOS", servicos, y);
      y = adicionarListaPDF(doc, "BRINDES", brindes, y + 4);
      y = adicionarObrigacoes(doc, y + 6);

      doc.setDrawColor(...dourado);
      doc.setLineWidth(0.5);
      doc.line(margem, y, pageWidth - margem, y);
      y += 12;

      const dataAtual = new Date().toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });
      doc.setFont("helvetica", "italic");
      doc.setFontSize(9);
      doc.setTextColor(...douradoEscuro);
      doc.text("Emitido em " + dataAtual, margem, y);
      doc.text("I&S Personalizados", pageWidth - margem, y, {
        align: "right",
      });
      y += 14;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(...preto);
      doc.text("_______________________________", margem, y);
      doc.text("_______________________________", pageWidth / 2 + 10, y);
      y += 7;
      doc.text("Contratante", margem, y);
      doc.text("Contratado", pageWidth / 2 + 10, y);

      const nomeArquivo = (nome || "contrato")
        .toLowerCase()
        .replace(/\s+/g, "_")
        .replace(/[^a-z0-9_]/g, "") +
        "_contrato.pdf";

      doc.save(nomeArquivo);
    };
  });
})();
