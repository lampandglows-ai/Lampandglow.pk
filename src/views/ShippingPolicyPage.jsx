'use client'

import { useEffect, useState } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import PublicContentLayout from '../components/PublicContentLayout'
import { db } from '../utils/firebase.js'

const EMPTY_MESSAGE = 'Shipping policy information will be available soon.'

export default function ShippingPolicyPage() {
  const [policy, setPolicy] = useState({
    content: '',
    loading: true,
    emptyMessage: EMPTY_MESSAGE,
  })

  useEffect(() => {
    // Use the same document as shippingPolicyService.savePolicy in the admin.
    const policyRef = doc(db, 'shippingPolicies', 'default')

    // Listen for admin updates and do not publish an outdated cached document
    // while Firestore is waiting for the latest server version.
    const unsubscribe = onSnapshot(
      policyRef,
      { includeMetadataChanges: true },
      (snapshot) => {
        if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) {
          setPolicy({
            content: '',
            loading: false,
            emptyMessage: 'Connecting to the latest shipping policy. Please wait or refresh if this persists.',
          })
          return
        }

        const content = snapshot.exists() ? snapshot.data().content : ''
        setPolicy({
          content: typeof content === 'string' ? content : '',
          loading: false,
          emptyMessage: EMPTY_MESSAGE,
        })
      },
      (error) => {
        console.error('Error loading shipping policy:', error)
        setPolicy({
          content: '',
          loading: false,
          emptyMessage: 'Unable to load the shipping policy. Please refresh the page or contact us.',
        })
      }
    )

    return unsubscribe
  }, [])

  return (
    <PublicContentLayout
      title="Shipping Policy"
      description="Everything you need to know about delivery, shipping charges and order fulfilment."
      content={policy.content}
      loading={policy.loading}
      emptyMessage={policy.emptyMessage}
    />
  )
}
