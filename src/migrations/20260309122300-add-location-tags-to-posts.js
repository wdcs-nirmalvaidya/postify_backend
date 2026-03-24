'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('posts', 'location', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn('posts', 'tags', {
      type: Sequelize.JSONB,
      allowNull: true,
      defaultValue: [] // default to empty array
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('posts', 'location');
    await queryInterface.removeColumn('posts', 'tags');
  }
};
