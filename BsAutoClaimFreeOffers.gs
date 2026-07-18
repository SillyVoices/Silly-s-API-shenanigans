const cookie = "" //I better not leak my personal information here
const webhook = "" //discord


const storeAPI = "https://store.supercell.com/brawlstars"
const claimAPI = "https://store.supercell.com/api/v4/brawlstars/offer/claim"

const debug = false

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


// abc123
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
    sendToWebhook("response returned with a response code" + response.getResponseCode())
  }
  return response.getContentText()

}

async function main() {
  sendToWebhook("checking Store...")
  let offers = await getOffers()

  let matches = parseDataState(offers)
  for (let str of matches) {
    console.log(str)
    Utilities.sleep(5000)
    let claim = claimFreeOffer(str)
    if (claim == 200) {
      sendToWebhook("claimed " + str)
    } else {
      sendToWebhook("Error or already Claimed " + str)
    }
  }
  sendToWebhook("Finished checking!")
}




