export default {
  name: 'contactForm',
  type: 'document',
  title: 'Form submissions',
  readOnly: true,
  __experimental_actions: [/*'create',*/ /*'update',*/ 'delete' /*'publish'*/],
  fields: [
    {
      name: 'contactFormData',
      type: 'contactFormData'
    }
  ],
  preview: {
    select: {
      title: 'contactFormData.name',
      email: 'contactFormData.email',
      company: 'contactFormData.company',
      phone: 'contactFormData.phone',
    },
    prepare({ title, email, company, phone }) {
      const subtitle = [company, email, phone].filter(Boolean).join(' · ')
      return { title: title || 'Contact form', subtitle }
    },
  }
}
