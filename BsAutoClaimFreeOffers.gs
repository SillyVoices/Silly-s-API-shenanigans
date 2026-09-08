const cookie = ""

const googlesheetsId = ""
//Hopefully I did not leak any personal information.
const webhook = ""

const storeAPI = "https://store.supercell.com/brawlstars"
const claimAPI = "https://store.supercell.com/api/v4/brawlstars/offer/claim"

const debug = false

function writeToSheets(value, range) {
  if (range && value) {
    let sheet = SpreadsheetApp.openById(googlesheetsId)
    sheet.getRange("A" + range).setValue(value)
  }
}

function getAllValues() {
  let values = {}
  let sheet = SpreadsheetApp.openById(googlesheetsId).getActiveSheet()
  let lastRow = sheet.getLastRow()
  if (lastRow == 0) {
    console.log(lastRow)
    lastRow = 1
  }
  let data = sheet.getRange('A1:A' + lastRow).getValues()
  console.log(data)
  for (i in data) {
    console.log(data[i])
    values[(String(data[i]).replace("[\[\]\ \']"))] = true
  }
  console.log(values)
  return values
}

function sendToWebhook(msg) {
  if (webhook != "") {
    let payload = {
      content: msg
    };
    UrlFetchApp.fetch(webhook, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      payload: JSON.stringify(payload)
    })
  }
}

function claimFreeOffer(sku) {
  const body = JSON.stringify({
    skus: [sku]
  });
  const response = UrlFetchApp.fetch(claimAPI, {
    method: "post",
    headers: {
      "accept": "*/*",
      "content-type": "application/json",
      "cookie": cookie,
      "Referer": "https://store.supercell.com/brawlstars?boost=chosen"
    },
    payload: body,
    muteHttpExceptions: true
  });
  return response.getResponseCode() //200 succcess, 400 fail
  console.log(response.getContentText());
}

function parseDataState(text) {
  const regex = /com\.supercell\.laser\.scid\.specialoffertier0\.free:chronos:\d+-\d+:\d+&/g;

  return [...text.matchAll(regex)]
    .map(match => match[0].replace("&", ""));
}

async function getOffers() {
  let response = UrlFetchApp.fetch(storeAPI, {
    headers: {
      "Content-Type": "application/json",
      "cookie": cookie,
      "user-agent": "Mozilla/5.0"
    },
    method: "GET"
  });

  if (response.getResponseCode != 200) {
    //sendToWebhook("response returned with a response code " + response.getResponseCode())
  }
  return response.getContentText()

}

async function main() {
  let webhookMessage = []
  let offers = await getOffers()
  let claimed = getAllValues()
  let matches = parseDataState(offers)
  if (matches.length > 10) {
    webhookMessage.push("Matches more than 10")
    try {
      sendToWebhook(webhookMessage.join("\n"))
    } catch (error) {
      console.log("Webhook had failed to send: " + error)
    }
    return
  }
  webhookMessage.push("checking Store...")
  let sheetIndex = 1
  for (let i = 0; i < matches.length; i++) {
    let str = matches[i]
    console.log(str)
    if (claimed[str]) {
      webhookMessage.push("Already Claimed " + str)
      continue
    }
    writeToSheets(str, sheetIndex)
    sheetIndex = sheetIndex + 1
    let claim = claimFreeOffer(str)
    if (claim == 200) {
      webhookMessage.push("Claimed " + str)
    } else {
      webhookMessage.push("Error or already Claimed " + str)
    }
    Utilities.sleep(5000)
  }
  webhookMessage.push("Finished Checking")
  try {
    sendToWebhook(webhookMessage.join("\n"))
  } catch (error) {
    console.log("Webhook had failed to send: " + error)
  }
}






