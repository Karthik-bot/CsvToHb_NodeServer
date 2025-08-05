const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");
const HbFunction = require("./hubspotFunction");
// Directory and file to monitor
const excelFileDirectory = path.join(__dirname, "excelFileFolder");
const companyExcelFilePath = path.join(excelFileDirectory, "companyFinal2.xlsx");
const orderExcelFilePath = path.join(excelFileDirectory, "orderFinal.xlsx");
const xlsx = require("xlsx");
let lastModifiedTimes = {
  company: 0,
  order: 0,
};

async function checkFileChangeAndUpload(isCompany) {
  const filePath = isCompany ? companyExcelFilePath : orderExcelFilePath;
  const fileKey = isCompany ? "company" : "order"; // Use key to store modification times

  try {
    const stats = await fs.promises.stat(filePath); // Use promises for cleaner async code

    const modifiedTime = stats.mtimeMs;
    if (modifiedTime > lastModifiedTimes[fileKey]) {
      console.log(`File change detected for ${fileKey}, processing and uploading data...`);
      lastModifiedTimes[fileKey] = modifiedTime; // Update last modified time

      // Process and upload data
      if (isCompany) {
        try {
          var responseCompany=await parseExcelAndMapProperties(companyExcelFilePath);
          console.log("Company data successfully uploaded."+responseCompany);
          return responseCompany;
        } catch (error) {
          console.error("Error in parsing company Excel:", error.message);
          return error;
        }
      } else {
        try {
          const parsedRecords = parseOrderDetailFromXLSX(orderExcelFilePath);
          var response = await uploadOrderToHubSpot(parsedRecords);
          console.log("Order data loop ended"+response);
          return response;
        } catch (error) {
          console.error("Error uploading order data to HubSpot:", error.message);
          return error;
        }
      }
    } else {
      console.log(`No changes detected in the ${fileKey} file.`);
    }
  } catch (error) {
    console.error(`Error checking file stats for ${fileKey}:`, error.message);
  }
}

// Function to upload data to HubSpot
async function uploadCompanyToHubSpot(data) {
  let counter = 0;
  var ListOfResp=[];
  for (const record of data) {
    counter++;
    var response = await HbFunction.createCompany(record);
    ListOfResp.push(response)
     
   if(counter==1)
    {return ;}
  }
  return ListOfResp;

}
async function uploadOrderToHubSpot(data) {
  let counter = 0;
  var ListOfResp=[];

  for (const record of data) {

    var response = await HbFunction.createOrder(record);
    ListOfResp.push(response)

      console.log("Counter reached limit");
      
    
  }
  return ListOfResp;
}
// API route to manually trigger file check
router.post("/uploadCSVData", (req, res) => {
  checkFileChangeAndUpload(true);
  res.send("CSV file check triggered.");
});

async function parseExcelAndMapProperties(excelFilePath) {
  const columnMapping = {
    Cust: "fdm4_account_number",
    Name: "name",
    Adr1: "address",
    Adr2: "address2",
    Adr3: "address3",
    City: "city",
    ST: "state",
    ZIP: "zip",
    CTR: "country",
    TELEPHONE: "phone",
    "FAX NO": "fax_number",
    "Attention To": "attention_to",
    SR1: "sr1__c",
    "Acct Slsm": "act_slm__c",
    TERMS: "terms",
    CREDLIM: "credit_line__c",
    PCD: "price_level__c",
    STS: "account_status__c",
    BG: "bg",
    Type: "type__c",
    DATEADD: "date_created__c",
    SC: "account_designation__c",
    "Inside sales rep": "inside_sales_rep",
    "CY Sales": "total_current_year_sales__c",
    "CY Units": "total_current_year_units__c",
    "LY Sales": "total_past_year_sales__c",
    "LY Units": "total_past_year_units__c",
    "LY YTD Sales": "total_past_year_ytd_sales__c",
    "LY YTD Units": "total_past_year_ytd_units__c",
    "2 YR Sales": "total_2_years_previous_sales__c",
    "2 YR Units": "total_2_years_previous_units__c",
    Subcategory: "subcategory",
    "Security Pin": "security_pin",
    "This Year Revenue Goal": "this_year_revenue_goal",
    "YTD Increase %": "ytd_increase__",
    "YTD Increase (Units)": "ytd_increase_units",
    "Previous Year Over Year %": "previous_year_over_year",
    "Previous Year Over Year Units": "previous_year_over_year_units"
    
  };

  const percentageFields = [
    "ytd_increase__",
    "ytd_increase_units",
    "previous_year_over_year",
    "previous_year_over_year_units",
  ];

  try {
    // Read the Excel file
    const workbook = xlsx.readFile(excelFilePath);
    const sheetName = workbook.SheetNames[0]; // Get the first sheet
    const sheet = workbook.Sheets[sheetName];

    // Convert the sheet to JSON
    const jsonData = xlsx.utils.sheet_to_json(sheet, { raw: false });

    // Map columns and process percentage fields
    const records = jsonData.map((row) => {
      const mappedRow = {};
      for (const [key, value] of Object.entries(row)) {
        const mappedKey = columnMapping[key] || key;
        let processedValue = value;

        // Handle percentage fields
        if (
          percentageFields.includes(mappedKey) &&
          typeof processedValue === "string"
        ) {
          processedValue =
            parseFloat(processedValue.replace("%", "").trim()) || 0;
        }

        mappedRow[mappedKey] = processedValue;
      }
      return mappedRow;
    });

    // Upload data to HubSpot
    var responseCompany = await uploadCompanyToHubSpot(records);
    return responseCompany;
  } catch (error) {
    console.error("Error processing Excel file:", error.message);
    return "error";
  }
}

function parseOrderDetailFromXLSX(filePath) {
  const workbook = xlsx.readFile(filePath);
  const sheetName = workbook.SheetNames[0]; // Get the first sheet
  const sheet = workbook.Sheets[sheetName];

  // Convert the sheet to JSON format
  const jsonData = xlsx.utils.sheet_to_json(sheet);

  const mappingProperties = {
    Cust: "fdm4_account_number",
    "Order #": "hs_external_order_id",
    "PO #": "po",
    "Ship Date": "ship_date",
    "Invoice Date": "invoice_date",
    "# of units": "of_units",
    "Order Value": "hs_total_price",
  };

  // Map the JSON data to the desired format
  const mappedData = jsonData.map((row) => {
    const mappedRow = {};
    for (const [key, value] of Object.entries(row)) {
      const mappedKey = mappingProperties[key] || key;
      mappedRow[mappedKey] = value;
    }
    return mappedRow;
  });
  return mappedData;
  // await uploadOrderToHubSpot(mappedData);
}

router.post("/getcompanybyFdm", async (req, res) => {
  var response = await HbFunction.getCompanyIDByFdm4(req.body.num);
  res.send(response);
});

router.post("/addOrder", async (req, res) => {
  // parseOrderDetail();
  try {
    var parsedRecords = parseOrderDetailFromXLSX(orderExcelFilePath);
    var response = await uploadOrderToHubSpot(parsedRecords);
    res.send(response);
    console.log("Data successfully uploaded to HubSpot." + response);
  } catch (error) {
    console.error(
      "Error uploading data to HubSpot:",
      error.response?.data || error.message
    );
  }
});

router.post("/addCompany", async (req, res) => {
  try {
    var data = await parseExcelAndMapProperties(companyExcelFilePath);
    res.send(data);
  } catch (e) {
    res.send(e);
  }
});
router.post("/getContent", async (req, res) => {
  var pgNum = req.body.PgNum;
  var pgSize = req.body.PgSize;

  const List = [1, 2, 3, 4, 5];

  var responseList = List.slice();
  res.send();
});

// Monitor the CSV file for changes every 10 seconds
setInterval(async () => {
  await checkFileChangeAndUpload(true);

  // await checkFileChangeAndUpload(false);
}, 10000); // Adjust interval as needed
module.exports = router;
