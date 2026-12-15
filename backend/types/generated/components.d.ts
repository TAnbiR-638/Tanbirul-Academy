import type { Schema, Struct } from '@strapi/strapi';

export interface QuizQuestion extends Struct.ComponentSchema {
  collectionName: 'components_quiz_questions';
  info: {
    description: 'One exam question. MCQ: prompt + options + correct option index (auto-graded). Written: prompt + optional model answer (marked by staff).';
    displayName: 'Question';
  };
  attributes: {
    correctIndex: Schema.Attribute.Integer &
      Schema.Attribute.SetMinMax<
        {
          min: 0;
        },
        number
      >;
    explanation: Schema.Attribute.Text;
    modelAnswer: Schema.Attribute.Text;
    options: Schema.Attribute.JSON;
    prompt: Schema.Attribute.Text & Schema.Attribute.Required;
    type: Schema.Attribute.Enumeration<['mcq', 'written']> &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<'mcq'>;
  };
}

declare module '@strapi/strapi' {
  export namespace Public {
    export interface ComponentSchemas {
      'quiz.question': QuizQuestion;
    }
  }
}
