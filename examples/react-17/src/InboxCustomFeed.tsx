import {
  CourierInbox,
  type CourierInboxFeed,
} from '@trycourier/courier-react-17'
import customInboxIcon from './assets/custom-inbox.svg?raw'
import jobsIcon from './assets/jobs-icon.svg?raw'
import postsIcon from './assets/posts-icon.svg?raw'
import mentionsIcon from './assets/mentions-icon.svg?raw'

const feeds: CourierInboxFeed[] = [
  {
    feedId: 'all',
    title: 'All',
    iconSVG: customInboxIcon,
    tabs: [
      {
        datasetId: 'all',
        title: 'All',
        filter: {}
      }
    ]
  },
  {
    feedId: 'jobs',
    title: 'Jobs',
    iconSVG: jobsIcon,
    tabs: [
      {
        datasetId: 'jobs',
        title: 'Jobs',
        filter: { tags: ['job'] }
      }
    ]
  },
  {
    feedId: 'my-posts',
    title: 'My Posts',
    iconSVG: postsIcon,
    tabs: [
      {
        datasetId: 'all-my-posts',
        title: 'All',
        filter: {}
      },
      {
        datasetId: 'comments',
        title: 'Comments',
        filter: { tags: ['comment'] }
      },
      {
        datasetId: 'reactions',
        title: 'Reactions',
        filter: { tags: ['reaction'] }
      },
      {
        datasetId: 'reposts',
        title: 'Reposts',
        filter: { tags: ['repost'] }
      }
    ]
  },
  {
    feedId: 'mentions',
    title: 'Mentions',
    iconSVG: mentionsIcon,
    tabs: [
      {
        datasetId: 'mentions',
        title: 'Mentions',
        filter: { tags: ['mention'] }
      }
    ]
  }
];

export default function InboxCustomFeed() {
  return (
    <CourierInbox feeds={feeds} />
  );
}

