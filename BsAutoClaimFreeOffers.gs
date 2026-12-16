const scriptProperties = PropertiesService.getScriptProperties() //can be deleted
const cookie = scriptProperties.getProperty("cookie") /// use plain string if you want
const googleSheetsId = scriptProperties.getProperty("googleSheetsId") //google sheets to save what u redeemed so u wont redeem it twice 
const discordWebhook = scriptProperties.getProperty("discordWebhook")

const storeAPI = "https://store.supercell.com/brawlstars"
const claimAPI = "https://store.supercell.com/api/v4/brawlstars/offer/claim"

const debug = false

function writeToSheets(value, range) {
  let now = new Date()
  if (range && value) {
    let sheet = SpreadsheetApp.openById(googleSheetsId)
    sheet.getRange("A" + range).setValue(value)
    sheet.getRange("B" + range).setValue(now)
  }
}

function getAllValues() {
  let sheet = SpreadsheetApp.openById(googleSheetsId).getActiveSheet()
  let lastRow = sheet.getLastRow()
  if (lastRow == 0) {
    //console.log(lastRow)
    lastRow = 1
  }
  let data = sheet.getRange('A1:A' + lastRow).getValues()

  return new Set(data)

}

function sendToWebhook(msg) {
  try {
    if (discordWebhook != "") {
      let payload = {
        content: msg
      };
      UrlFetchApp.fetch(discordWebhook, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        payload: JSON.stringify(payload)
      })
    }
  } catch (error) {
    console.log(error)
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
  const regex = /com\.supercell\.laser\.scid\.specialoffertier0\.free:chronos:\d+-\d+:\d+/gm;
  let codes = [...text.matchAll(regex)].map(match => match[0])
  console.log(codes)
  console.log(codes.length + " codes found")
  return codes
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

const redeemCooldown = 30 * 1000

async function main() {
  let webhookMessage = []
  let offers = await getOffers()
  let claimedDatabase = getAllValues()
  let matches = parseDataState(offers)

  if (matches.length > claimedDatabase.length + 10) {
    webhookMessage.push("Matches more than " + String(claimedDatabase.length + 10))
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
    //console.log(str)
    writeToSheets(str, sheetIndex)
    sheetIndex = sheetIndex + 1
    if (!claimedDatabase.has(str)) {
      let claim = claimFreeOffer(str)
      if (claim == 200) {
        webhookMessage.push("Claimed " + str)
      } else {
        webhookMessage.push("Error or already Claimed " + str)
      }
      Utilities.sleep(redeemCooldown)
    } else {
      continue
    }
  }
  webhookMessage.push("Finished Checking")
  sendToWebhook(webhookMessage.join("\n"))
}

