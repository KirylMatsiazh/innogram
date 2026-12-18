import { coreServiceConfig } from "../config/core.js";
import { AppError } from "../error/app-error.js";

export async function coreRequest<T>(
  method: 'GET' | 'POST',
  path: string,
  options: { query?: Record<string, string>; body?: unknown } = {},
): Promise<T | null> {
  //build the address

    if(method === 'POST' && !options.body){
        throw new Error("POST request doesn't contain body.");
    }
    let address = new URL(coreServiceConfig.coreServiceUrl + path);
    let headers;
    const body = options.body ? JSON.stringify(options.body) : undefined;
    let response;
    const query = options.query;

    if(query){
        for(const e in query){
            address.searchParams.set(e, query[e]);
        }
    }
    if(body){
        headers = {
            "x-internal-key": coreServiceConfig.internalKey,
            "Content-Type": "application/json"
        };
    }
    else{
        headers = {"x-internal-key": coreServiceConfig.internalKey};
    }

  //send the request
    try{
        response = await fetch(address, {
          method: method,
          headers: headers,
          body: body,
          signal: AbortSignal.timeout(5000)
        });
    }
    catch{
        throw new AppError(503, 'User service is unavailable');
    }

    //look at the answer
    if(response){
        if(response.status >= 200 && response.status <= 299){
            try{
                const result = await response.json();
                return result;
            }
            catch{
                throw new AppError(502, "Received a non-json result from core microservice.");
            }
        }
        if(response.status === 404){
            return null;
        }
        if(response.status === 409){
            throw new AppError(409, 'Email or username already in use');
        }
    }
    console.error(response.status, await response.text());
    throw new AppError(502, 'User service returned an unexpected response');
}