import { portalClient } from './portalClient';
import type { ZaloConversation, ZaloMessage } from '@/domain/entities/tenant';

export const zaloSupportService = {
  getConversations: async (): Promise<ZaloConversation[]> => {
    try {
      const res = await portalClient.get('/zalo/conversations');
      return Array.isArray(res.data) ? res.data : [];
    } catch {
      return [];
    }
  },

  getMessages: async (conversationId: string): Promise<ZaloMessage[]> => {
    try {
      const res = await portalClient.get(`/zalo/conversations/${conversationId}/messages`);
      return Array.isArray(res.data) ? res.data : [];
    } catch {
      return [];
    }
  },

  assignToMe: async (conversationId: string, agentId: string, agentName: string): Promise<ZaloConversation> => {
    try {
      const res = await portalClient.post(`/zalo/conversations/${conversationId}/assign`, { agentId, agentName });
      if (res.data) return res.data;
    } catch {
      // Empty
    }
    return {
      id: conversationId,
      zaloUserId: 'zalo_user',
      customerName: 'Khách Hàng Zalo',
      status: 'HUMAN_TAKEN',
      assignedAgentId: agentId,
      assignedAgentName: agentName,
      lastMessage: 'Đang tiếp nhận hỗ trợ',
      lastMessageAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };
  },

  handoffToBot: async (conversationId: string): Promise<ZaloConversation> => {
    try {
      const res = await portalClient.post(`/zalo/conversations/${conversationId}/handoff-bot`);
      if (res.data) return res.data;
    } catch {
      // Empty
    }
    return {
      id: conversationId,
      zaloUserId: 'zalo_user',
      customerName: 'Khách Hàng Zalo',
      status: 'BOT_HANDLING',
      lastMessage: 'Đã chuyển lại cho Bot AI',
      lastMessageAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };
  },

  sendStaffMessage: async (conversationId: string, content: string, agentName: string): Promise<ZaloMessage> => {
    const timeStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    try {
      const res = await portalClient.post(`/zalo/conversations/${conversationId}/messages`, { content, agentName });
      if (res.data) return res.data;
    } catch {
      // Empty
    }
    return {
      id: 'msg-' + Date.now(),
      conversationId,
      senderType: 'STAFF',
      senderName: agentName,
      content,
      createdAt: timeStr,
    };
  },
};

