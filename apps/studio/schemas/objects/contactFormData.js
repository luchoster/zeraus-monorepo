export default {
  name: 'contactFormData',
  type: 'object',
  title: 'Form Data',
  fields: [
    {
      name: 'email',
      type: 'email',
      title: 'Email',
    },
    {
      name: 'name',
      type: 'string',
      title: 'Name',
    },
    {
      name: 'company',
      type: 'string',
      title: 'Company',
    },
    {
      name: 'phone',
      type: 'string',
      title: 'Phone',
    },
    {
      name: 'message',
      type: 'text',
      title: 'Message',
    },
  ],
}
