import { backendUrl } from './backend';
import {io} from 'socket.io-client';

export const initSocket = async () => {
    const option = {
        'force new connection': true,
        reconnectionAttempts: 'Infinity',
        timeout: 10000,
        transports: ['websocket'],
    };
    // console.log(process.env.REACT_APP_BACKEND_URL);
    return io(backendUrl || window.location.origin, option);
    
};