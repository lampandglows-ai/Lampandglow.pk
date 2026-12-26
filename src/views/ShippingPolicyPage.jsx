'use client'

import { useEffect, useState } from 'react'
import { collection, query, where, limit, onSnapshot } from 'firebase/firestore'
import PublicContentLayout from '../components/PublicContentLayout'
import { db } from '../utils/firebase.js'

const EMPTY_MESSAGE = 'Shipping policy information will be available soon.'

export default function ShippingPolicyPage() {
  const [policy, setPolicy] = useState({
    page: null,
    loading: true,
    emptyMessage: EMPTY_MESSAGE,
  })

  useEffect(() => {
    // This explicit route takes precedence over /[slug]. Read the same
    // published CMS page that is edited in /admin/pages, not the legacy
    // shippingPolicies/default document.
    const policyQuery = query(
      collection(db, 'pages'),
      where('slug', '==', 'shipping-policy'),
      where('isPublished', '==', true),
      limit(1)
    )

    return onSnapshot(
      policyQuery,
      { includeMetadataChanges: true },
      (snapshot) => {
        if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) {
          setPolicy({
            page: null,
            loading: false,
            emptyMessage: 'Connecting to the latest shipping policy. Please wait or refresh if this persists.',
          })
          return
        }

        const page = snapshot.empty ? null : snapshot.docs[0].data()
        setPolicy({ page, loading: false, emptyMessage: EMPTY_MESSAGE })
      },
      (error) => {
        console.error('Error loading shipping policy:', error)
        setPolicy({
          page: null,
          loading: false,
          emptyMessage: 'Unable to load the shipping policy. Please refresh the page or contact us.',
        })
      }
    )
  }, [])

  const { page, loading, emptyMessage } = policy

  return (
    <PublicContentLayout
      title={page?.title || 'Shipping Policy'}
      description={page?.description || ''}
      content={typeof page?.content === 'string' ? page.content : ''}
      loading={loading}
      emptyMessage={emptyMessage}
    />
  )
}
