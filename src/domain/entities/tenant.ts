export interface TenantSummaryDto {
  id: string;
  slug: string;
  name: string;
  adminEmail?: string;
  status?: string;
}

export interface UserTenantResolutionDto {
  isSuperAdmin: boolean;
  role: string;
  tenantId: string | null;
  tenantSlug: string | null;
  tenantName: string | null;
  subdomain: string | null;
}

export interface ZaloConversation {
  id: string;
  zaloUserId: string;
  customerName: string;
  customerPhone?: string;
  status: 'BOT_HANDLING' | 'HUMAN_TAKEN';
  assignedAgentId?: string;
  assignedAgentName?: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount?: number;
  customerAvatar?: string;
}

export interface ZaloMessage {
  id: string;
  conversationId: string;
  senderType: 'CUSTOMER' | 'BOT' | 'STAFF';
  senderId?: string;
  senderName: string;
  content: string;
  createdAt: string;
}
