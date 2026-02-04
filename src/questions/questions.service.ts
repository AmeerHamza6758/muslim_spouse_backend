import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Question } from './entities/question.entity';
import { In, Repository } from 'typeorm';
import { QuestionTagsService } from 'src/question-tags/question-tags.service';
import { TitlesService } from 'src/titles/titles.service';
import { QuestionAnswer } from './entities/question-answer.entity';
import { SaveUserAnswersDto } from './dto/save-user-answer.dto';
import { User } from 'src/users/entities/user.entity';
import { UserAnswer } from './entities/user-answer.entity';
import { UserFilter } from 'src/user-filters/entities/user-filter.entity';

@Injectable()
export class QuestionsService {
  constructor(
    @InjectRepository(Question)
    private readonly questionsRepository: Repository<Question>,
    @InjectRepository(QuestionAnswer)
    private readonly questionAnswerRepository: Repository<QuestionAnswer>,
    @InjectRepository(UserAnswer)
    private readonly userAnswerRepository: Repository<UserAnswer>,
    @InjectRepository(UserFilter)
    private readonly userFiltersRepository: Repository<UserFilter>,
    private readonly questionTagsService: QuestionTagsService,
    private readonly titlesService: TitlesService,
  ) {}

  getRepo() {
    return this.questionsRepository;
  }

  async create(body: CreateQuestionDto, image?: Express.Multer.File) {
    const { prev_question_id, tag_id, title_id, options } = body;
    const question = new Question();
    let newOrder = 1;
    let subOrder = 1;

    if (prev_question_id) {
      const prevQuestion = await this.questionsRepository.findOne({
        where: { id: prev_question_id },
      });

      if (!prevQuestion) throw new Error('Previous question not found');

      newOrder = prevQuestion.order + 1;
      subOrder = prevQuestion.sub_order + 1;

      // Shift all questions that come after prevQuestion (excluding same title_id)
      await this.questionsRepository
        .createQueryBuilder()
        .update(Question)
        .set({ order: () => '"order" + 1' }) // Increment order
        .where('order >= :newOrder', { newOrder })
        .andWhere('title_id != :titleId', { titleId: title_id ?? null })
        .execute();

      question.prevQuestion = prevQuestion;
    } else {
      // Find the latest question to determine order and sub_order
      const latestQuestion = await this.questionsRepository.findOne({
        where: {},
        order: { order: 'DESC' },
      });

      newOrder = (latestQuestion?.order ?? 0) + 1;
      subOrder = (latestQuestion?.sub_order ?? 0) + 1;
    }

    if (tag_id) question.tag = await this.questionTagsService.findOne(tag_id);

    if (title_id) {
      question.title = await this.titlesService.findOne(title_id);

      const existingTitleQuestion = await this.questionsRepository.findOne({
        where: { title: { id: title_id } },
        order: { order: 'DESC' },
      });

      if (existingTitleQuestion) newOrder = existingTitleQuestion.order; // Maintain order for the same title
    }

    const maxSubOrder = await this.questionsRepository
      .createQueryBuilder('q')
      .select('COALESCE(MAX(q.sub_order), 0) + 1', 'nextSubOrder')
      .getRawOne();

    subOrder = maxSubOrder?.nextSubOrder || 1;

    // Save the new question
    const { image: _, ...bodyWithoutImage } = body;
    const savedQuestion = await this.questionsRepository.save({
      ...question,
      ...bodyWithoutImage,
      order: newOrder,
      sub_order: subOrder,
      ...(image && { image: image.path }),
      type: body.type as 'multiple_choice' | 'text',
    });

    // Save answer options if provided
    if (options) {
      const parsedOptions = JSON.parse(options);
      const answers = parsedOptions.map((option) => ({
        question: { id: savedQuestion.id },
        answer_text: option.option,
        allows_input: option.allows_input,
      }));
      await this.questionAnswerRepository.save(answers);
    }

    return savedQuestion;
  }
  async truncateQuestionsTable() {
    const queryRunner =
      this.questionsRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Truncate all related tables with CASCADE to handle foreign keys
      await queryRunner.query(`
            TRUNCATE TABLE question_answers, questions, question_tags, titles RESTART IDENTITY CASCADE;
        `);

      await queryRunner.commitTransaction();
      console.log('✅ Tables truncated successfully!');
    } catch (error) {
      await queryRunner.rollbackTransaction();
      console.error('❌ Error truncating tables:', error);
    } finally {
      await queryRunner.release();
    }
  }
  async fixOrder() {
    // await this.truncateQuestionsTable();
  }
  async findAll(userId: number) {
    return await this.questionsRepository
      .createQueryBuilder('question')
      .leftJoinAndSelect('question.title', 'title')
      .leftJoinAndSelect('question.tag', 'tag')
      .leftJoinAndSelect('question.answers', 'answers')
      .leftJoinAndSelect('question.prevQuestion', 'prevQuestion')
      .leftJoinAndSelect(
        'question.userAnswers',
        'userAnswers',
        'userAnswers.user_id = :userId',
        { userId },
      )
      .leftJoinAndSelect('userAnswers.questionAnswer', 'questionAnswer')
      .orderBy('question.created_at', 'DESC')
      // .orderBy('question.order', 'ASC')
      .addOrderBy('question.sub_order', 'ASC')
      .addOrderBy('answers.id', 'ASC') // Ensure answers are sorted by id
      .getMany();
  }
  async findOne(id: number) {
    return await this.questionsRepository.findOne({
      where: { id },
      relations: ['title', 'tag', 'answers', 'prevQuestion'],
    });
  }
  getFilteredQuestions(questions: Question[], user: User) {
    // Filter questions by gender from meta field
    return questions.filter((question) => {
      let questionGender = 'both'; // Default to 'both'

      try {
        const meta = JSON.parse(question.meta as string); // Parse meta JSON
        questionGender = meta.gender || 'both'; // Extract gender
      } catch (error) {
        console.warn(
          `Invalid meta JSON for question ID ${question.id}:`,
          error,
        );
      }

      return questionGender === 'both' || questionGender === user.gender;
    });
  }
  async getNextQuestionsV1(user: User): Promise<any> {
    // Fetch all questions sorted by order and sub_order
    const allQuestions: Question[] = await this.questionsRepository.find({
      relations: ['title', 'answers', 'prevQuestion'],
      order: { order: 'ASC', sub_order: 'ASC' },
    });

    const filteredQuestions = this.getFilteredQuestions(allQuestions, user);

    // Fetch user answers
    const userAnswers: UserAnswer[] = await this.userAnswerRepository.find({
      where: { user: { id: user.id } },
      relations: ['question', 'questionAnswer'],
    });

    // Convert user answers into a lookup object
    const userAnswerMap = new Map<number, string>();
    userAnswers.forEach((ans) => {
      userAnswerMap.set(
        ans.question.id,
        ans.answer_text || ans.questionAnswer?.answer_text || '',
      );
    });

    // Group questions by title and sort them
    const questionsByTitle = new Map<number, Question[]>();
    for (const question of filteredQuestions) {
      const titleId = question.title?.id || 0;
      if (!questionsByTitle.has(titleId)) {
        questionsByTitle.set(titleId, []);
      }
      questionsByTitle.get(titleId)?.push(question);
    }

    // 🔹 Ensure questions remain sorted within each title
    questionsByTitle.forEach((questions) => {
      questions.sort((a, b) => a.order - b.order || a.sub_order - b.sub_order);
    });

    // 🔹 Find the next set of unanswered questions **while checking prevQuestion logic**
    for (const [titleId, questions] of questionsByTitle.entries()) {
      let shouldReturn = false;
      const questionsToReturn: {
        id: number;
        text: string;
        type: 'multiple_choice' | 'text';
        prevQuestion: any;
        prevAnswer: any;
        meta: any;
        answers: { id: number; text: string; allows_input: boolean }[];
      }[] = [];

      for (const question of questions) {
        if (userAnswerMap.has(question.id)) continue;

        // ✅ Check prevQuestion logic properly
        if (question.prevQuestion) {
          const prevAnswer = userAnswerMap.get(question.prevQuestion.id);
          if (prevAnswer !== question.prev_question_answer_text) {
            continue; // Skip if the previous answer does not match
          }
        }

        shouldReturn = true;

        questionsToReturn.push({
          id: question.id,
          text: question.text,
          type: question.type,
          prevQuestion: question.prevQuestion as any,
          prevAnswer: question.prev_question_answer_text,
          meta: question.meta,
          answers: question.answers
            .sort((a, b) => a.id - b.id) // Sort answers by ID
            .map((a) => ({
              id: a.id,
              text: a.answer_text || '',
              allows_input: a.allows_input,
            })),
        });
      }

      if (shouldReturn) {
        return {
          title: questions[0].title?.name || 'Untitled',
          questions: questionsToReturn,
        };
      }
    }

    return { message: 'No more questions available.' };
  }
  async getNextQuestionV2(user: User): Promise<any> {
    // Fetch all questions sorted by order and sub_order
    const allQuestions: Question[] = await this.questionsRepository.find({
      relations: ['title', 'answers', 'prevQuestion'],
      order: { order: 'ASC', sub_order: 'ASC' },
    });

    const filteredQuestions = this.getFilteredQuestions(allQuestions, user);

    // Fetch user answers
    const userAnswers: UserAnswer[] = await this.userAnswerRepository.find({
      where: { user: { id: user.id } },
      relations: ['question', 'questionAnswer'],
    });

    // Convert user answers into a lookup object
    const userAnswerMap = new Map<number, string>();
    userAnswers.forEach((ans) => {
      userAnswerMap.set(
        ans.question.id,
        ans.answer_text || ans.questionAnswer?.answer_text || '',
      );
    });

    // Sort questions properly within each title
    filteredQuestions.sort(
      (a, b) => a.order - b.order || a.sub_order - b.sub_order,
    );

    // Iterate over questions and return the first unanswered one
    for (const question of filteredQuestions) {
      if (userAnswerMap.has(question.id)) continue;

      // ✅ Check prevQuestion logic properly
      if (question.prevQuestion) {
        const prevAnswer = userAnswerMap.get(question.prevQuestion.id);
        if (prevAnswer !== question.prev_question_answer_text) {
          continue; // Skip if the previous answer does not match
        }
      }

      // Return the **first** unanswered question
      return {
        title: question.title?.name || 'Untitled',
        question: {
          id: question.id,
          text: question.text,
          type: question.type,
          prevQuestion: question.prevQuestion as any,
          prevAnswer: question.prev_question_answer_text,
          meta: question.meta,
          answers: question.answers
            .sort((a, b) => a.id - b.id) // Sort answers by ID
            .map((a) => ({
              id: a.id,
              text: a.answer_text || '',
              allows_input: a.allows_input,
            })),
        },
      };
    }

    return { message: 'No more questions available.' };
  }
  async update(
    id: number,
    body: UpdateQuestionDto,
    image?: Express.Multer.File,
  ) {
    const { prev_question_id, tag_id, title_id, options } = body;

    const question = await this.questionsRepository.findOne({
      where: { id },
      relations: ['prevQuestion', 'tag', 'title'],
    });

    if (!question) throw new NotFoundException('Question not found');

    // Restrict changing the question type
    if (question.type && question.type !== body.type) {
      throw new ForbiddenException('Question type cannot be changed once set.');
    }

    let newOrder = question.order;
    let subOrder = question.sub_order;

    // Handle reordering if `prev_question_id` changes
    if (prev_question_id) {
      const prevQuestion = await this.questionsRepository.findOne({
        where: { id: prev_question_id },
      });

      if (!prevQuestion)
        throw new NotFoundException('Previous question not found');

      newOrder = prevQuestion.order + 1;
      subOrder = prevQuestion.sub_order + 1;

      // Shift all following questions forward (excluding same title_id)
      await this.questionsRepository
        .createQueryBuilder()
        .update(Question)
        .set({ order: () => '"order" + 1' }) // Increment order
        .where('order >= :newOrder', { newOrder })
        .andWhere('title_id != :titleId', { titleId: title_id ?? null })
        .execute();

      question.prevQuestion = prevQuestion;
      question.prev_question_answer_text = body.prev_question_answer_text;
    } else {
      question.prevQuestion = null;
      question.prev_question_answer_text = '';
    }

    // Update tag and title
    if (tag_id) question.tag = await this.questionTagsService.findOne(tag_id);

    if (title_id) {
      question.title = await this.titlesService.findOne(title_id);

      // Ensure `sub_order` increments correctly for same `title_id`
      const maxSubOrder = await this.questionsRepository
        .createQueryBuilder('q')
        .select('COALESCE(MAX(q.sub_order), 0) + 1', 'nextSubOrder')
        .where('q.title_id = :titleId', { titleId: title_id })
        .getRawOne();

      subOrder = maxSubOrder?.nextSubOrder || 1;

      // Maintain same order for the same title
      const existingTitleQuestion = await this.questionsRepository.findOne({
        where: { title: { id: title_id } },
        order: { order: 'DESC' },
      });

      if (existingTitleQuestion) newOrder = existingTitleQuestion.order;
    }

    // Update question fields
    question.order = newOrder;
    question.sub_order = subOrder;
    question.type = body.type as 'multiple_choice' | 'text';
    question.meta = body.meta;

    if (image) question.image = image.path;

    // Save updated question
    const updatedQuestion = await this.questionsRepository.save(question);

    // ✅ **Handle options update only if changed**
    if (options) {
      const parsedOptions = JSON.parse(options);

      // Fetch existing answers (those linked to the current question)
      const existingAnswers = await this.questionAnswerRepository.find({
        where: { question: { id } },
      });

      // Create a map of existing answers by their ID for easy lookup
      const existingAnswerMap = new Map(
        existingAnswers.map((a) => [a.id, a]), // Using ID for lookup
      );

      // Find new answers that are not already present in existing answers
      const newAnswers = parsedOptions.filter(
        (option) => !existingAnswerMap.has(option.id), // Lookup using ID
      );

      // Find removed answers (those that were in the existing answers but are not in the new options)
      const removedAnswers = existingAnswers.filter(
        (answer) => !parsedOptions.some((option) => option.id === answer.id), // Compare by ID
      );

      // ✅ **Insert new answers**
      if (newAnswers.length > 0) {
        await this.questionAnswerRepository.save(
          newAnswers.map((option) => ({
            question: { id: updatedQuestion.id },
            answer_text: option.option,
            allows_input: option.allows_input,
          })),
        );
      }

      // ✅ **Soft delete removed answers only if there are changes**
      if (removedAnswers.length > 0) {
        await this.questionAnswerRepository.update(
          removedAnswers.map((answer) => answer.id),
          { deleted_at: () => 'NOW()' }, // Soft delete the removed options (set `deleted_at` to current time)
        );
      }

      // ✅ **Update existing answers if needed** (only update those that remain)
      const updatedAnswers = parsedOptions.filter(
        (option) => existingAnswerMap.has(option.id), // Lookup by ID for the update
      );

      for (const updatedOption of updatedAnswers) {
        const existingAnswer = existingAnswerMap.get(updatedOption.id);

        // Only update the answer if its text has changed or allows_input is modified
        if (existingAnswer) {
          const isTextChanged =
            existingAnswer.answer_text !== updatedOption.option;
          const isAllowsInputChanged =
            existingAnswer.allows_input !== updatedOption.allows_input;

          // Only update if something has changed
          if (isTextChanged || isAllowsInputChanged) {
            existingAnswer.answer_text = updatedOption.option;
            existingAnswer.allows_input = updatedOption.allows_input;
            await this.questionAnswerRepository.save(existingAnswer);
          }
        }
      }
    }

    return updatedQuestion;
  }
  async remove(id: number) {
    await this.questionsRepository.softDelete({ id });
  }
  async saveOrUpdateAnswers(user: User, body: SaveUserAnswersDto) {
    const userAnswers: any[] = [];

    for (const answerDto of body.answers) {
      const question = await this.questionsRepository.findOne({
        where: { id: answerDto.questionId },
      });

      if (!question) {
        throw new Error(`Question with ID ${answerDto.questionId} not found`);
      }

      const questionAnswer = await this.questionAnswerRepository.findOne({
        where: { id: answerDto.questionAnswerId },
      });

      if (!questionAnswer) {
        throw new Error(
          `Question Answer with ID ${answerDto.questionAnswerId} not found`,
        );
      }

      let userAnswer = await this.userAnswerRepository.findOne({
        where: { user: { id: user.id }, question: { id: question.id } },
      });

      if (userAnswer) {
        userAnswer.answer_text = answerDto.answer_text;
        userAnswer.questionAnswer = questionAnswer;
      } else {
        userAnswer = this.userAnswerRepository.create({
          user,
          question,
          questionAnswer,
          answer_text: answerDto.answer_text,
        });
      }

      userAnswers.push(userAnswer);

      if (question.show_on_profile) {
        const dynamicFilter = {
          questionId: question.id.toString(),
          answerId: questionAnswer.id.toString(),
          answerText: answerDto.answer_text,
        };

        let userFilters = await this.userFiltersRepository.findOne({
          where: { user: { id: user.id } },
        });

        if (userFilters) {
          const filters = userFilters.filters || {};
          const dynamicFilters = filters.dynamicFilters || [];
          const existingIndex = dynamicFilters.findIndex(
            (f: any) => f.questionId === dynamicFilter.questionId,
          );

          if (existingIndex > -1) {
            dynamicFilters[existingIndex] = dynamicFilter;
          } else {
            dynamicFilters.push(dynamicFilter);
          }

          userFilters.filters = {
            ...filters,
            dynamicFilters,
          };

          await this.userFiltersRepository.save(userFilters);
        } else {
          const newUserFilter = this.userFiltersRepository.create({
            filters: {
              dynamicFilters: [dynamicFilter],
            },
            user,
          });

          await this.userFiltersRepository.save(newUserFilter);
        }
      }
    }

    return await this.userAnswerRepository.save(userAnswers);
  }

  async getFilters(user: User) {
    return await this.questionsRepository
      .find({
        where: { show_on_profile: true },
        relations: [
          'title',
          'answers',
          'userAnswers.user',
          'userAnswers.questionAnswer',
        ],
      })
      .then((questions) =>
        questions.map(
          ({ userAnswers, answers, ...questionWithoutAnswers }) => ({
            ...questionWithoutAnswers,
            userAnswer: userAnswers.find((obj) => obj?.user?.id === user.id)
              ? {
                  ...userAnswers.find((obj) => obj?.user?.id === user.id),
                  user: undefined,
                }
              : null,
            answers: answers
              .sort((a, b) => a.id - b.id)
              .map(({ id, answer_text, allows_input }) => ({
                id,
                text: answer_text || '',
                allows_input,
              })),
          }),
        ),
      );
  }
  async findByIds(ids: string[]) {
    return await this.questionsRepository.find({ where: { id: In(ids) } });
  }
  async getOption(id: number) {
    return await this.questionAnswerRepository.findOne({
      where: { id },
    });
  }
}
