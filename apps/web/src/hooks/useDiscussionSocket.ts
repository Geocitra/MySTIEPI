import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { API_ORIGIN, getAccessToken, refreshAccessToken } from '../lib/api';
import type { ChatMessageItem } from '../lib/studentApi';

export function useDiscussionSocket(
  discussionId: string,
  onNewMessage: (msg: ChatMessageItem) => void
) {
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const onMsgRef = useRef(onNewMessage);
  onMsgRef.current = onNewMessage;

  useEffect(() => {
    const token = getAccessToken();
    if (!discussionId || !token) {
      setConnected(false);
      return;
    }

    const socket = io(API_ORIGIN, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;
    let retriedAuth = false;

    const handleConnect = () => {
      retriedAuth = false;
      socket.emit('join_discussion', discussionId, (ack?: { success?: boolean }) => {
        if (ack?.success) {
          setConnected(true);
        }
      });
    };

    const handleConnectError = async (err: Error) => {
      setConnected(false);
      if (err.message === 'UNAUTHORIZED' && !retriedAuth) {
        retriedAuth = true;
        const freshToken = await refreshAccessToken();
        if (freshToken && socketRef.current === socket) {
          socket.auth = { token: freshToken };
          socket.connect();
          return;
        }
      }
      socket.disconnect();
    };

    const handleDisconnect = () => {
      setConnected(false);
    };

    const handleMessage = (msg: ChatMessageItem) => {
      onMsgRef.current(msg);
    };

    socket.on('connect', handleConnect);
    socket.on('connect_error', handleConnectError);
    socket.on('disconnect', handleDisconnect);
    socket.on('receive_discussion_message', handleMessage);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('connect_error', handleConnectError);
      socket.off('disconnect', handleDisconnect);
      socket.off('receive_discussion_message', handleMessage);
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [discussionId]);

  const sendViaSocket = (message: string): Promise<boolean> => {
    const socket = socketRef.current;
    if (!socket || !socket.connected || !discussionId) {
      return Promise.resolve(false);
    }
    return new Promise((resolve) => {
      socket.emit(
        'send_discussion_message',
        { discussionId, message },
        (ack?: { success?: boolean }) => resolve(Boolean(ack?.success))
      );
    });
  };

  return { connected, sendViaSocket };
}
