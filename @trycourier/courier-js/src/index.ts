/*

     ,gggg,
   ,88"""Y8b,
  d8"     `Y8
 d8'   8b  d8                                      gg
,8I    "Y88P'                                      ""
I8'             ,ggggg,    gg      gg   ,gggggg,   gg    ,ggg,    ,gggggg,
d8             dP"  "Y8ggg I8      8I   dP""""8I   88   i8" "8i   dP""""8I
Y8,           i8'    ,8I   I8,    ,8I  ,8'    8I   88   I8, ,8I  ,8'    8I
`Yba,,_____, ,d8,   ,d8'  ,d8b,  ,d8b,,dP     Y8,_,88,_ `YbadP' ,dP     Y8,
  `"Y8888888 P"Y8888P"    8P'"Y88P"`Y88P      `Y88P""Y8888P"Y8888P      `Y8

===========================================================================

 More about Courier: https://courier.com
 TypeScript/JavaScript Documentation: https://github.com/trycourier/courier-web/tree/main/@trycourier/courier-js

===========================================================================

*/

// Types
import {
  CourierApiRegion,
  CourierApiUrls,
  DEFAULT_COURIER_API_URLS,
  EU_COURIER_API_URLS,
  getCourierApiUrls,
  getCourierApiUrlsForRegion
} from './types/courier-api-urls';
import { CourierBrand, CourierBrandSettings, CourierBrandColors, CourierBrandEmail, CourierBrandInApp } from './types/brands';
import {
  CourierUserPreferences,
  CourierUserPreferencesStatus,
  CourierUserPreferencesChannel,
  CourierUserPreferencesPaging,
  CourierUserPreferencesTopic,
  CourierUserPreferencesTopicResponse,
  CourierDigestScheduleOption,
  CourierPreferencePage,
  CourierPreferencePageSection,
  CourierPreferencePageTopic,
  CourierPreferencePageBrand,
  CourierPreferencePageChannelConfigs,
  CourierPreferencePageChannelLabel,
  RecipientPreference,
} from './types/preference';
import { CourierDevice, CourierToken } from './types/token';
import {
  CourierGetInboxMessageResponse,
  CourierGetInboxMessagesResponse,
  InboxMessage,
  InboxAction,
  InboxActionAlign,
  InboxActionStyle,
  CourierGetInboxMessagesQueryFilter,
} from './types/inbox';
import { InboxMessageEvent, InboxMessageEventEnvelope, ProductEventEnvelope } from './types/socket/protocol/messages';
import {
  Conversation,
  ConversationList,
  ConversationMessage,
  ConversationMessageContent,
  ConversationMessageList,
  ConversationNote,
  ConversationNoteList,
  ConversationActor,
  ConversationReadPosition,
  ConversationParticipant,
  ConversationPendingMessage,
  ConversationsChange,
  ConversationsPaging,
  ConversationStatus,
  ConversationViewer,
} from './types/conversations';
import { CourierTrackingEvent } from './types/tracking-event';

// Client
import { CourierClient, CourierClientOptions, CourierProps } from './client/courier-client';
import { BrandClient } from './client/brand-client';
import { TokenClient } from './client/token-client';
import { PreferenceClient } from './client/preference-client';
import { InboxClient } from './client/inbox-client';
import { ListClient } from './client/list-client';
import { TrackingClient } from './client/tracking-client';
import { ConversationsClient } from './client/conversations-client';
import { CourierRequestError } from './utils/request';

export type {
  CourierProps,
  CourierClientOptions,
  CourierBrand,
  CourierBrandSettings,
  CourierBrandColors,
  CourierBrandEmail,
  CourierBrandInApp,
  CourierApiRegion,
  CourierApiUrls,
  CourierUserPreferences,
  CourierUserPreferencesStatus,
  CourierUserPreferencesChannel,
  CourierUserPreferencesPaging,
  CourierUserPreferencesTopic,
  CourierUserPreferencesTopicResponse,
  CourierDigestScheduleOption,
  CourierPreferencePage,
  CourierPreferencePageSection,
  CourierPreferencePageTopic,
  CourierPreferencePageBrand,
  CourierPreferencePageChannelConfigs,
  CourierPreferencePageChannelLabel,
  RecipientPreference,
  CourierDevice,
  CourierToken,
  CourierGetInboxMessageResponse,
  CourierGetInboxMessagesResponse,
  InboxMessage,
  InboxAction,
  InboxActionAlign,
  InboxActionStyle,
  InboxMessageEventEnvelope,
  CourierGetInboxMessagesQueryFilter,
  CourierTrackingEvent,
  ProductEventEnvelope,
  Conversation,
  ConversationList,
  ConversationMessage,
  ConversationMessageContent,
  ConversationMessageList,
  ConversationNote,
  ConversationNoteList,
  ConversationActor,
  ConversationReadPosition,
  ConversationParticipant,
  ConversationPendingMessage,
  ConversationsChange,
  ConversationsPaging,
  ConversationStatus,
  ConversationViewer,
};

export {
  DEFAULT_COURIER_API_URLS,
  EU_COURIER_API_URLS,
  getCourierApiUrls,
  getCourierApiUrlsForRegion,
  InboxMessageEvent,
};

export {
  CourierClient,
  BrandClient,
  TokenClient,
  PreferenceClient,
  InboxClient,
  ListClient,
  TrackingClient,
  ConversationsClient,
  CourierRequestError,
};

// Listeners
import { AuthenticationListener } from './shared/authentication-listener';
export type { AuthenticationListener };

// Shared
import { Courier } from './shared/courier';
export { Courier };
