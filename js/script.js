(function () {
  const form = document.getElementById("contratoForm");
  const btnDownload = document.getElementById("btnDownload");
  const servicosContainer = document.getElementById("servicosContainer");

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

  function adicionarServico() {
    const item = document.createElement("div");
    item.className = "servico-item";
    item.innerHTML =
      '<input type="text" name="servico[]" placeholder="Descreva o serviço" maxlength="200" />' +
      '<button type="button" class="btn-remover" onclick="removerServico(this)">Remover</button>';
    servicosContainer.appendChild(item);
  }

  window.removerServico = function (btn) {
    const itens = servicosContainer.querySelectorAll(".servico-item");
    if (itens.length > 1) {
      btn.closest(".servico-item").remove();
    } else {
      btn.closest(".servico-item").querySelector('input[type="text"]').value = "";
    }
  };

  window.adicionarServico = adicionarServico;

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
    const servicos = formData.getAll("servico[]").filter((s) => s.trim() !== "");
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
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(...dourado);
      doc.text("SERVIÇOS CONTRATADOS", margem, y);
      y += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(...preto);

      if (servicos.length === 0) {
        doc.text("Não informado.", margem, y);
        y += 8;
      } else {
        servicos.forEach(function (servico, i) {
          doc.text((i + 1) + ". " + servico, margem, y);
          y += 7;
        });
      }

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
        "IS Eventos e Personalizados",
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

      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(...dourado);
      doc.text("SERVIÇOS CONTRATADOS", margem, y);
      y += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(...preto);

      if (servicos.length === 0) {
        doc.text("Não informado.", margem, y);
        y += 8;
      } else {
        servicos.forEach(function (servico, i) {
          doc.text((i + 1) + ". " + servico, margem, y);
          y += 7;
        });
      }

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
      doc.text("IS Eventos e Personalizados", pageWidth - margem, y, {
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
