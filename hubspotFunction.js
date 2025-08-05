const hubspot = require("@hubspot/api-client");
require("dotenv").config();
const axios = require("axios");

const hubspotClient = new hubspot.Client({
  accessToken: process.env.HUBSPOT_API_KEY,
});
async function createDeal(data) {
  const properties = {
    dealname: data.name,
  };
  const SimplePublicObjectInputForCreate = {
    // associations: [
    //   {
    //     types: [
    //       { associationCategory: "HUBSPOT_DEFINED", associationTypeId: 0 },
    //     ],
    //     to: { id: "string" },
    //   },
    // ],
    objectWriteTraceId: "string",
    properties,
  };

  try {
    const apiResponse = await hubspotClient.crm.deals.basicApi.create(
      SimplePublicObjectInputForCreate
    );
    console.log(
      "api response of create deal " + JSON.stringify(apiResponse, null, 2)
    );
    return apiResponse;
  } catch (e) {
    e.message === "HTTP request failed"
      ? console.error(JSON.stringify(e.response, null, 2))
      : console.error(e);
  }
  return "error";
}

async function createCompany(properties) {
  let Cid = null; // Initialize company ID
  console.log(
    "Parsed properties in create company:",
    JSON.stringify(properties)
  );

  // Fetch the Company ID by fdm4_account_number
  const responseOfSearch = await getCompanyIDByFdm4(
    properties.fdm4_account_number
  );
  console.log("Response of search:", JSON.stringify(responseOfSearch));

  
    if (
      Array.isArray(responseOfSearch.results) &&
      responseOfSearch.results.length > 0
    ) {
      Cid = responseOfSearch.results[0].id;
       await updateCompany(properties,Cid)
      console.log("Company ID found (from array) returning :", Cid);
      return;
    } else if (responseOfSearch.id) {
      Cid = responseOfSearch.id;
      await updateCompany(properties,Cid)

      console.log("Company ID found (direct) returning :", Cid);
      return;
    } else {
      if(responseOfSearch.total==0)
        {
          console.log("inside response of search total zero creating comapny");
          const SimplePublicObjectInputForCreate = {
            // associations: [
            //   {
            //     types: [
            //       { associationCategory: "HUBSPOT_DEFINED", associationTypeId: 0 },
            //     ],
            //     to: { id: "string" },
            //   },
            // ],
            objectWriteTraceId: "string",
            properties,
          };
          console.log(
            "data in create company" + JSON.stringify(SimplePublicObjectInputForCreate)
          );
          try {
            const apiResponse = await hubspotClient.crm.companies.basicApi.create(
              SimplePublicObjectInputForCreate
            );
            console.log(
              "create comapny response " + JSON.stringify(apiResponse, null, 2)
            );
            return apiResponse;
          } catch (e) {
            console.log("error in create comapny" + e);
            return "error";
          }
        }
     
    }

 
}
async function updateCompany(properties,companyId)
{
  
  const SimplePublicObjectInput = { objectWriteTraceId: "string", properties };
  const idProperty = undefined;
  
  try {
    const apiResponse = await hubspotClient.crm.companies.basicApi.update(companyId, SimplePublicObjectInput, idProperty);
    console.log("response of company update"+JSON.stringify(apiResponse, null, 2));

    return apiResponse;
  } catch (e) {
    e.message === 'HTTP request failed'
      ? console.error("Error in company update"+JSON.stringify(e.response, null, 2))
      : console.error(e)
      return error
  }
}
async function getCompanyIDByFdm4(FDM_number) {
  console.log("searching company" + FDM_number);
  const PublicObjectSearchRequest = {
    // query: "string",
    // limit: 0,
    // after:
    sorts: [],
    properties: [],
    filterGroups: [
      {
        filters: [
          {
            propertyName: "fdm4_account_number",
            value: FDM_number,
            operator: "EQ",
          },
        ],
      },
    ],
  };

  try {
    const apiResponse = await hubspotClient.crm.companies.searchApi.doSearch(
      PublicObjectSearchRequest
    );
    console.log("the status code "+apiResponse)

    console.log("response of search" + JSON.stringify(apiResponse, null, 2));
    return apiResponse;
  } catch (e) {
    console.log("error in search company by fdm" + e);

    return "error in try";
  }
}
function convertExcelDateToISO8601(excelDate) {
  const epoch = new Date(1900, 0, 1); // Excel dates start from Jan 1, 1900
  const daysOffset = excelDate - 2; // Excel incorrectly considers 1900 as a leap year
  const date = new Date(epoch.getTime() + daysOffset * 24 * 60 * 60 * 1000);
  date.setUTCHours(0, 0, 0, 0); // Set time to midnight UTC
  return date.toISOString(); // Return as ISO 8601 string
}

async function searchOrders(orderID) {
  const url = "https://api.hubapi.com/crm/v3/objects/orders/search";

  const headers = {
    Accept: "application/json",
    "Content-Type": "application/json",
    Authorization: `Bearer ${process.env.HUBSPOT_API_KEY}`,
  };

  const data = {
    filterGroups: [
      {
        filters: [
          {
            propertyName: "hs_external_order_id", 
            value: orderID, 
            operator: "EQ", 
          },
        ],
      },
    ],
  };

  try {
    const response = await axios.post(url, data, { headers });
    console.log("Response data of search :", response.data);
    if (response.data.total > 0 && response.data.results.length > 0) {
      return response.data.results[0].id; // Order exists
    } else {
      return false; // Order does not exist
    }
  } catch (error) {
    console.error("Error during order search:", error.response?.data || error.message);
    return false
  }
}


async function createOrder(properties) {
  try {
    let Cid = null; // Initialize company ID
    console.log("Parsed properties:", JSON.stringify(properties));

    // Fetch the Company ID by fdm4_account_number
    const responseOfSearch = await getCompanyIDByFdm4(
      properties.fdm4_account_number
    );
    console.log("Response of search:", JSON.stringify(responseOfSearch));

    if (responseOfSearch !== "error") {
      if (
        Array.isArray(responseOfSearch.results) &&
        responseOfSearch.results.length > 0
      ) {
        Cid = responseOfSearch.results[0].id;
        console.log("Company ID found (from array):", Cid);
      } else if (responseOfSearch.id) {
        Cid = responseOfSearch.id;
        console.log("Company ID found (direct):", Cid);
      } else {
        console.log("No valid company ID found.");
      }
    } else {
      console.log("Search resulted in an error.");
    }
    properties.hs_order_name=properties.hs_external_order_id.toString();
    var orderExist= await searchOrders( properties.hs_external_order_id);
  
      
    // Prepare the data payload for HubSpot API
    if (properties.ship_date) {
      properties.ship_date = convertExcelDateToISO8601(properties.ship_date);
    }
    if (properties.invoice_date) {
      properties.invoice_date = convertExcelDateToISO8601(
        properties.invoice_date
      );
    }
    properties.hs_currency_code = "USD";
    console.log("Data payload for order creation:", JSON.stringify(properties));

    const data = {
      associations: Cid
        ? [
          {
            types: [
              {
                associationCategory: "HUBSPOT_DEFINED",
                associationTypeId: 509, // Adjust association type ID if needed
              },
            ],
            to: {
              id: Cid,
            },
          },
        ]
        : [],
      objectWriteTraceId: "string",
      properties,
    };
    if(orderExist!=false)
      {
        // console.log("order exist "+orderExist)
        // const url = `https://api.hubapi.com/crm/v3/objects/order/${orderExist}`; // Correct API path
        // const response = await axios.patch(url, {properties}, {
        //   headers: {
        //     Authorization: `Bearer ${process.env.HUBSPOT_API_KEY}`,
        //     "Content-Type": "application/json",
        //   },
        // });
    
        // console.log("Order updatedd:", response.data);
        console.log("order exists rturning ")
        return;
      }
    // API request to create the order
    const url = "https://api.hubapi.com/crm/v3/objects/orders"; // Correct API path
    const response = await axios.post(url, data, {
      headers: {
        Authorization: `Bearer ${process.env.HUBSPOT_API_KEY}`,
        "Content-Type": "application/json",
      },
    });

    console.log("Order created successfully:", response.data);
    return response.data;
  } catch (error) {
    console.error(
      "Error creating order:",
      error.response?.data || error.message
    );
    return "error";
  }
}


module.exports = {
  createDeal,
  createCompany,
  createOrder,
  getCompanyIDByFdm4,
};
