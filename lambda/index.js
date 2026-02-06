// AWS SDK v3 - Essential for modern runtimes (Node.js 18+)
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  PutCommand,
  ScanCommand,
} = require("@aws-sdk/lib-dynamodb");

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

/**
 * Helper function to build standardized Alexa response.
 */
function buildResponse(text) {
  return {
    version: "1.0",
    response: {
      outputSpeech: {
        type: "PlainText",
        text,
      },
      shouldEndSession: false,
    },
  };
}

exports.handler = async (event) => {
  // Log for debugging in CloudWatch
  console.log("EVENTO RECEBIDO:", JSON.stringify(event, null, 2));

  try {
    const { type, intent } = event.request;
    const userId = event.session.user.userId;

    // 1. Handle Skill Launch
    if (type === "LaunchRequest") {
      return buildResponse(
        "Olá Gabriel! Sou sua assistente de finanças. Diga algo como: recebi mil reais, ou: quanto eu tenho de saldo?",
      );
    }

    // 2. Handle Intent Requests
    if (type === "IntentRequest") {
      const intentName = intent.name;

      // --- LOGIC: REGISTER EXPENSE OR INCOME ---
      if (
        intentName === "RegistrarGastoIntent" ||
        intentName === "RegistrarReceitaIntent"
      ) {
        const slots = intent.slots;
        const rawValor = slots?.valor?.value;
        const categoria =
          slots?.categoria?.value || slots?.fonte?.value || "geral";

        // Input validation
        if (!rawValor || rawValor === "?") {
          return buildResponse(
            "Não consegui entender o valor. Pode repetir o comando?",
          );
        }

        // Decimal handling (comma to dot conversion)
        const valorNumerico = Number(rawValor.replace(",", "."));

        if (isNaN(valorNumerico)) {
          return buildResponse(
            "O valor informado não é válido. Tente dizer o número claramente.",
          );
        }

        // Define type for persistence
        const tipo =
          intentName === "RegistrarGastoIntent" ? "GASTO" : "RECEITA";

        const item = {
          userId: userId,
          dataHora: new Date().toISOString(),
          valor: valorNumerico,
          categoria: categoria.toLowerCase(),
          tipo: tipo,
        };

        // Persist to DynamoDB
        await docClient.send(
          new PutCommand({
            TableName: "FinancasGabriel",
            Item: item,
          }),
        );

        const saudacao = tipo === "RECEITA" ? "Boa, Gabriel!" : "Registrado.";
        return buildResponse(
          `${saudacao} Salvei sua ${tipo.toLowerCase()} de ${valorNumerico} reais em ${categoria}.`,
        );
      }

      // --- LOGIC: QUERY BALANCE (NOSQL AGGREGATION) ---
      if (intentName === "ConsultarSaldoIntent") {
        // Perform Scan with filter to ensure we only get Gabriel's data
        const data = await docClient.send(
          new ScanCommand({
            TableName: "FinancasGabriel",
            FilterExpression: "userId = :uid",
            ExpressionAttributeValues: { ":uid": userId },
          }),
        );

        let totalReceitas = 0;
        let totalGastos = 0;

        // In-memory aggregation processing
        data.Items.forEach((item) => {
          if (item.tipo === "RECEITA") {
            totalReceitas += item.valor;
          } else if (item.tipo === "GASTO") {
            totalGastos += item.valor;
          }
        });

        const saldoFinal = totalReceitas - totalGastos;

        return buildResponse(
          `Gabriel, seu total de receitas é ${totalReceitas.toFixed(2)} reais e de gastos é ${totalGastos.toFixed(2)}. Seu saldo atual é de ${saldoFinal.toFixed(2)} reais.`,
        );
      }
    }

    // 3. Default Response (Fallback)
    return buildResponse(
      "Ainda não sei como processar esse pedido. Tente registrar um gasto ou pedir seu saldo.",
    );
  } catch (error) {
    console.error("ERRO CRÍTICO:", error);
    return buildResponse(
      "Tive um erro interno ao acessar seu banco de dados. Verifique os logs da Lambda.",
    );
  }
};
