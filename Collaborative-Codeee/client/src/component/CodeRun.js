import { backendUrl } from '../backend';

export default async function executeCode(code, languageChoice, inputData = '') {
    try {
        const response = await fetch(backendUrl + '/api/execute', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code, languageChoice, inputData }),
        });
        return await response.json();
    } catch {
        return { success: false, output: 'Could not reach the compiler.' };
    }
}
